import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { DemoStage, useInView, type SceneDefinition } from '@portfolio/demo-engine/react';
import { motionTokens } from '@portfolio/tokens';
import { PlayerControls } from '../PlayerControls/PlayerControls.tsx';
import { useOptionalDisplaySettings } from '../settings/DisplaySettings.tsx';
import { DemoStill, type DemoStillProps } from './DemoStill.tsx';
import { clearHandoff, takeHandoff } from './handoff.ts';
import { useCoordinatedPlayback } from './PlaybackCoordinator.tsx';
import { useStageReady } from './useStageReady.ts';
import '../MediaFrame/media-frame.css';
import './demo-playback.css';

export type DemoPlaybackProps = {
  /** Loads the scene's code. Called once, as the demo nears the viewport. */
  load: () => Promise<SceneDefinition>;
  /** Names the demo in its Play and Pause buttons. */
  label: string;
  /** PlayerControls over the demo. Off inside a ProjectCard, where the demo is decorative. */
  controls?: boolean;
  /** Shown in the frame if the scene's code fails to load. */
  placeholder?: string;
  /** A hero's opening frame, shown until the scene draws over it (DemoStill). */
  still?: DemoStillProps;
  /**
   * A scene that doesn't move, such as a figure drawn as a scene: drawn once
   * at its staticTime, with no clock, no playback slot and no controls.
   */
  frozen?: boolean;
};

/**
 * A coded demo inside a MediaFrame. Prerendered pages ship the empty frame;
 * the scene's code loads when the frame comes within a screen of view, then
 * fades in already in the page's theme. Playback comes from
 * useCoordinatedPlayback: the engine's rules plus the coordinator's limit.
 */
export function DemoPlayback({ load, label, controls = true, placeholder, still, frozen = false }: DemoPlaybackProps) {
  const host = useRef<HTMLDivElement>(null);
  const [cached] = useState(() => loaded.has(load));
  const { scene, failed } = useSceneNearView(host, load);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // A still already shows the frame, and a scene that loaded on this visit is there at once.
  const loading = useLoadingShimmer(host, { enabled: !still && !cached, done: ready || failed });
  return (
    <div ref={host} className="demo-playback" data-player-host data-cached={cached || undefined}>
      {still && <DemoStill {...still} />}
      {loading && <span className="demo-playback-loading" data-pending={loading === 'pending' || undefined} data-leaving={loading === 'leaving' || undefined} aria-hidden="true" />}
      {scene && (frozen ? <Frozen scene={scene} overStill={!!still} onReady={onReady} /> : <Playing scene={scene} label={label} controls={controls} overStill={!!still} onReady={onReady} />)}
      {failed && !scene && placeholder && !still && <span className="media-frame-placeholder type-label-sm">{placeholder}</span>}
    </div>
  );
}

/**
 * How long a demo may sit in view without drawing before its frame shows it's
 * still loading. At normal speeds a demo loads a screen ahead and is ready long
 * before this, so the shimmer only ever shows on a slow connection.
 */
const LOADING_DELAY_MS = 1500;

/**
 * The empty frame's loading shimmer. The prerendered page carries it as
 * 'pending', which CSS shows after LOADING_DELAY_MS, so a slow connection
 * still downloading the page's code shows it too. Once the code runs, a
 * shimmer the CSS has already shown stays 'on'; otherwise it hides, and shows
 * after the frame has been in view for LOADING_DELAY_MS with nothing drawn. It
 * stays on until the scene is ready or the load fails, then is 'leaving' while
 * it fades out under the arriving scene.
 */
export function useLoadingShimmer(host: RefObject<HTMLDivElement | null>, { enabled, done }: { enabled: boolean; done: boolean }): false | 'pending' | 'on' | 'leaving' {
  const [phase, setPhase] = useState<'pending' | 'idle' | 'on' | 'leaving' | 'gone'>('pending');
  useEffect(() => {
    // Kept on only if the visitor is looking at it already: its fade has passed
    // the delay and it's on screen. The animation's own clock says so; before
    // the stylesheet arrives there's no animation, and no opacity to trust. One
    // further down hides, so it shows only after its own time in view.
    const shimmer = host.current?.querySelector(':scope > .demo-playback-loading');
    const faded = shimmer?.getAnimations?.().some(animation => Number(animation.currentTime ?? 0) >= LOADING_DELAY_MS) ?? false;
    const box = shimmer?.getBoundingClientRect();
    const onScreen = !!box && box.bottom > 0 && box.top < window.innerHeight;
    setPhase(faded && onScreen ? 'on' : 'idle');
  }, [host]);
  const [visible] = useInView(host, { enabled: enabled && phase === 'idle' });
  useEffect(() => {
    if (phase !== 'idle' || !enabled || done || !visible) return;
    const timer = setTimeout(() => setPhase('on'), LOADING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase, enabled, done, visible]);
  useEffect(() => {
    if (phase === 'on' && done) setPhase('leaving');
    if (phase !== 'leaving') return;
    const timer = setTimeout(() => setPhase('gone'), motionTokens.duration.slow.value);
    return () => clearTimeout(timer);
  }, [phase, done]);
  if (!enabled) return false;
  return phase === 'pending' || phase === 'on' || phase === 'leaving' ? phase : false;
}

function Playing({ scene, label, controls, overStill, onReady }: { scene: SceneDefinition; label: string; controls: boolean; overStill: boolean; onReady: () => void }) {
  const settings = useOptionalDisplaySettings();
  // A home card that opened this page hands over its frame, and the hero carries on from it.
  const [startTime] = useState(() => takeHandoff(scene.id) ?? scene.startTime);
  useEffect(() => clearHandoff(scene.id), [scene.id]);
  const stage = useRef<HTMLDivElement>(null);
  const ready = useStageReady(stage, overStill);
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);
  // Holds the first frame until the scene's images and fonts are in, so it fades in on the still's frame.
  const playback = useCoordinatedPlayback({ duration: scene.script.duration, startTime, staticTime: scene.staticTime, hold: !ready });

  return (
    // Inert while hidden, so Tab never lands on a Play button nobody can see.
    <div ref={playback.ref} className="demo-playback-stage" data-ready={ready || undefined} inert={!ready || undefined}>
      <div ref={stage} className="demo-playback-scene">
        <DemoStage scene={scene} time={playback.time} theme={settings?.resolvedTheme ?? 'light'} hideCursor={playback.resting} />
      </div>
      {controls && (
        <PlayerControls playing={playback.playing} paused={playback.paused || playback.resting} remaining={Math.max(1, Math.ceil(playback.remaining))} onToggle={playback.toggle} label={label} corner={scene.controlsCorner} />
      )}
    </div>
  );
}

/** A scene that doesn't move: one frame at its staticTime, faded in once its images and fonts are ready. */
function Frozen({ scene, overStill, onReady }: { scene: SceneDefinition; overStill: boolean; onReady: () => void }) {
  const settings = useOptionalDisplaySettings();
  const stage = useRef<HTMLDivElement>(null);
  const ready = useStageReady(stage, overStill);
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);
  return (
    <div className="demo-playback-stage" data-ready={ready || undefined}>
      <div ref={stage} className="demo-playback-scene">
        <DemoStage scene={scene} time={scene.staticTime ?? scene.startTime ?? 0} theme={settings?.resolvedTheme ?? 'light'} hideCursor />
      </div>
    </div>
  );
}

/**
 * How long to wait before trying a scene again after each failure in a row: a
 * quick second try for a blip, then longer gaps, so a connection that's down
 * isn't asked every moment. Coming back into view, the connection returning or
 * the tab showing again tries at once.
 */
const RETRY_MS = [2000, 4000, 8000, 16000, 30000];

/** A scene's stylesheets by its id, from the site's build; undefined when unknown. */
type SceneStylesheets = (sceneId: string) => Promise<readonly string[] | undefined>;
let sceneStylesheets: SceneStylesheets | undefined;

/**
 * How a site tells which stylesheets each scene needs, so a scene waits only on
 * its own after one fails. Without it, every failed stylesheet holds every scene.
 */
export function setSceneStylesheets(lookup: SceneStylesheets | undefined) {
  sceneStylesheets = lookup;
}

const hasRules = (link: HTMLLinkElement) => {
  try {
    return (link.sheet?.cssRules.length ?? 0) > 0;
  } catch {
    // Reading rules throws for another origin's sheet, which loaded, and in
    // Chrome for one of this site's own that failed.
    return new URL(link.href, location.href).origin !== location.origin;
  }
};

/** Stylesheets being fetched again, by href, so scenes retrying together share one request. */
const restoring = new Map<string, Promise<boolean>>();

function restore(old: HTMLLinkElement): Promise<boolean> {
  const href = old.getAttribute('href') ?? '';
  const pending = restoring.get(href);
  if (pending) return pending;
  const next = new Promise<boolean>(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', () => {
      old.remove();
      resolve(true);
    }, { once: true });
    link.addEventListener('error', () => {
      link.remove();
      resolve(false);
    }, { once: true });
    document.head.append(link);
  }).finally(() => restoring.delete(href));
  restoring.set(href, next);
  return next;
}

/**
 * Before a scene mounts: fetches again each of its stylesheets that failed, and
 * resolves whether they all came in. Vite counts a stylesheet as loaded once it
 * has asked for it, so after one fails, a retry or another scene that shares it
 * would arrive unstyled. On false the scene tries again later, and the still
 * (or the label) stays meanwhile.
 */
export async function restoreFailedStylesheets(sceneId: string): Promise<boolean> {
  // A scene's import resolves only after its stylesheets settle, so one without
  // rules here failed: Chrome gives a failed stylesheet an empty sheet, not none.
  // A replacement still loading has no rules either; restore() hands back its request.
  let failed = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter(link => link.getAttribute('href') && !hasRules(link));
  if (!failed.length) return true;
  const needs = await sceneStylesheets?.(sceneId).catch(() => undefined);
  if (needs) failed = failed.filter(link => needs.includes(link.getAttribute('href') ?? ''));
  const results = await Promise.all(failed.map(restore));
  return results.every(Boolean);
}

/** Scenes whose code has loaded, by loader. A second player for the same scene mounts at once. */
const loaded = new WeakMap<() => Promise<SceneDefinition>, SceneDefinition>();

/** A scene's code and its stylesheets, or a rejection if either didn't arrive. */
async function loadScene(load: () => Promise<SceneDefinition>): Promise<SceneDefinition> {
  const scene = await load();
  if (!(await restoreFailedStylesheets(scene.id))) throw new Error('A stylesheet the scene needs failed to load.');
  return scene;
}

/**
 * Loads the scene once the host is within a screen of the viewport. A scene
 * that already loaded on this visit, such as a home card's hero on its project
 * page, is there from the first render, so a page change can show it right
 * away. A new `load` doesn't reload; give DemoPlayback a key per demo instead.
 *
 * A scene that fails keeps trying while the page is open: after a growing gap
 * while it's near the screen, and at once when it comes back near, the
 * connection returns or the tab shows again. `failed` turns on after the second
 * failure in a row, so a blip that the quick retry covers never shows the
 * label, and off again once the scene arrives.
 */
export function useSceneNearView(host: RefObject<HTMLDivElement | null>, load: () => Promise<SceneDefinition>) {
  const [scene, setScene] = useState<SceneDefinition | null>(() => loaded.get(load) ?? null);
  const [failed, setFailed] = useState(false);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);
  useEffect(() => {
    const element = host.current;
    if (!element || loaded.has(loadRef.current)) return;
    let alive = true;
    let near = false;
    let busy = false;
    let failures = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      if (!alive || busy || !near || document.visibilityState === 'hidden') return;
      busy = true;
      clearTimeout(retry);
      const current = loadRef.current;
      loadScene(current).then(
        next => {
          loaded.set(current, next);
          if (!alive) return;
          stop();
          setFailed(false);
          setScene(() => next);
        },
        (error: unknown) => {
          busy = false;
          if (!alive) return;
          failures += 1;
          if (failures === 1) console.error('Demo failed to load; trying again', error);
          if (failures >= 2) setFailed(true);
          retry = setTimeout(attempt, RETRY_MS[Math.min(failures, RETRY_MS.length) - 1]);
        },
      );
    };
    const observer = new IntersectionObserver(entries => {
      near = entries[entries.length - 1]?.isIntersecting ?? near;
      attempt();
    }, { rootMargin: '100% 0px' });
    const onVisibility = () => attempt();
    const stop = () => {
      alive = false;
      clearTimeout(retry);
      observer.disconnect();
      window.removeEventListener('online', attempt);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    observer.observe(element);
    window.addEventListener('online', attempt);
    document.addEventListener('visibilitychange', onVisibility);
    return stop;
  }, [host]);
  return { scene, failed };
}

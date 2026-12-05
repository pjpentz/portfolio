import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { DemoStage, openingRemaining, useInView, type Corner, type SceneDefinition } from '@portfolio/demo-engine/react';
import { motionTokens } from '@portfolio/tokens';
import { LOADING_PULSE } from '../behaviors/loadingPulse.ts';
import { LOADING_REVEAL, revealPhase, type LoadingPhase } from '../behaviors/loadingReveal.ts';
import { useMediaQuery } from '../behaviors/useMediaQuery.ts';
import { PlayerControls, PlayerControlsLoading } from '../PlayerControls/PlayerControls.tsx';
import { useOptionalDisplaySettings } from '../settings/DisplaySettings.tsx';
import { DemoStill, type DemoStillProps } from './DemoStill.tsx';
import { clearHandoff, takeHandoff } from './handoff.ts';
import { useCoordinatedPlayback } from './PlaybackCoordinator.tsx';
import { useStageReady } from './useStageReady.ts';
import '../MediaFrame/media-frame.css';
import './demo-playback.css';

/**
 * Loads a scene's code. `priority` is a hint for the download: high for a demo on
 * screen, low for one that's only near, so it never gets ahead of a page change
 * or the demo a visitor is looking at.
 */
export type SceneLoad = (priority?: 'high' | 'low') => Promise<SceneDefinition>;

/**
 * What a demo's loading pill needs before its scene's code arrives: the
 * scene's length, where it starts and the corner its controls sit in
 * (demoTiming). A site lists them for its demos ahead of time.
 */
export type DemoTiming = { duration: number; startTime?: number; corner?: Corner };

/** A scene's DemoTiming. */
export function demoTiming(scene: SceneDefinition): DemoTiming {
  return {
    duration: scene.script.duration,
    ...(scene.startTime !== undefined && { startTime: scene.startTime }),
    ...(scene.controlsCorner !== undefined && { corner: scene.controlsCorner }),
  };
}

/** The whole seconds a player's pill shows. */
export const wholeSeconds = (seconds: number) => Math.max(1, Math.ceil(seconds));

export type DemoPlaybackProps = {
  /** Loads the scene's code. Called once, as the demo nears the viewport. */
  load: SceneLoad;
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
  /**
   * The scene's timing, for the loading pill (PlayerControlsLoading) a slow
   * load shows over the still. Without a still showing the frame breathes
   * instead, as it does without a timing and for a frozen scene.
   */
  timing?: DemoTiming;
};

/**
 * A coded demo inside a MediaFrame. Prerendered pages ship the frame with its
 * still; the scene's code loads when the frame comes within a screen of view,
 * then fades in already in the page's theme. Playback comes from
 * useCoordinatedPlayback: the engine's rules plus the coordinator's limit.
 */
export function DemoPlayback({ load, label, controls = true, placeholder, still, frozen = false, timing }: DemoPlaybackProps) {
  const host = useRef<HTMLDivElement>(null);
  const [cached] = useState(() => loaded.has(load));
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const { scene, failed } = useSceneNearView(host, load);
  const { visible: stillVisible, onLoad: onStillLoad } = useStillVisible(!!still);
  // A demo with nothing drawn breathes. Once its still is showing it looks
  // like the video, so its pill takes over and says the video is on its way.
  // Only a demo that can show a still has one.
  const pill = timing && !frozen && still ? timing : undefined;
  const loading = useLoadingShimmer(host, {
    enabled: !cached,
    finished: ready || failed,
    covered: !pill && stillVisible,
  });
  return (
    <div ref={host} className="demo-playback" data-player-host data-cached={cached || undefined}>
      {loading && <DemoLoading phase={loading} seconds={pill && wholeSeconds(openingRemaining(pill.duration, pill.startTime))} corner={pill?.corner} overStill={stillVisible} />}
      {still && <DemoStill {...still} skip={ready} onLoad={onStillLoad} />}
      {scene && (frozen ? <Frozen scene={scene} overStill={stillVisible} onReady={onReady} /> : <Playing scene={scene} label={label} controls={controls} overStill={stillVisible} onReady={onReady} />)}
      {failed && !scene && placeholder && !stillVisible && <span className="media-frame-placeholder type-label-sm">{placeholder}</span>}
    </div>
  );
}

/**
 * A demo still loading. With nothing drawn its frame breathes
 * (loading-pulse.css); over its still (`overStill`), a demo with a pill
 * (`seconds`) shows that instead. The prerendered page carries both, and
 * demo-playback.css picks by whether the page shipped the still, so the right
 * one shows before the page's code runs. useLoadingShimmer gives the phase.
 */
export function DemoLoading({ phase, seconds, corner, overStill = false }: { phase: LoadingPhase; seconds?: number; corner?: Corner; overStill?: boolean }) {
  return (
    <>
      <span className={`demo-playback-loading ${LOADING_REVEAL} ${LOADING_PULSE}`} {...revealPhase(overStill ? 'leaving' : phase)} aria-hidden="true" />
      {seconds !== undefined && <PlayerControlsLoading seconds={seconds} corner={corner} phase={phase} overStill={overStill} />}
    </>
  );
}

/**
 * Tracks whether a demo's opening still has loaded and matches the page's active
 * theme (demo-still.css hides an image still when a visitor overrides the system
 * theme; a markup still follows the page's theme).
 */
export function useStillVisible(hasStill: boolean) {
  const [stillLoaded, setStillLoaded] = useState<false | 'image' | 'markup'>(false);
  const onLoad = useCallback(({ followsTheme }: { followsTheme: boolean }) => setStillLoaded(followsTheme ? 'markup' : 'image'), []);
  const settings = useOptionalDisplaySettings();
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const themed = stillLoaded === 'markup' || !settings || settings.resolvedTheme === (systemDark ? 'dark' : 'light');
  const visible = hasStill && !!stillLoaded && themed;
  return { visible, onLoad };
}

/**
 * How long a demo may sit in view without drawing before its frame shows it's
 * still loading: the loadingDelay token, which the CSS reads too. Fast
 * connections draw stills and scenes well under it, so the pulse never flashes
 * on Wi-Fi, while slow connections get quick feedback instead of sitting on an
 * empty card.
 */
const LOADING_DELAY_MS = motionTokens.duration.loadingDelay.value;

/**
 * The empty frame's loading pulse. The prerendered page carries it as
 * 'pending', which CSS shows after LOADING_DELAY_MS, so a slow connection
 * still downloading the page's code shows it too. Once the code runs, a
 * pulse the CSS has already shown stays 'on'; otherwise it hides, and shows
 * after the frame has been in view for LOADING_DELAY_MS with nothing drawn. It
 * stays on until the scene is ready or the load fails (`finished`), or a still
 * covers it (`covered`), then is 'leaving' while it fades out underneath.
 * A finished demo stays finished. A still can stop covering it, as when a
 * visitor picks the other theme and CSS hides an image still: then, with the
 * scene still on its way, it comes back, at once if it hadn't faded out yet
 * and otherwise after the same time in view.
 */
export function useLoadingShimmer(
  host: RefObject<HTMLDivElement | null>,
  { enabled, finished, covered }: { enabled: boolean; finished: boolean; covered: boolean },
): false | LoadingPhase {
  const [phase, setPhase] = useState<'pending' | 'idle' | 'on' | 'leaving' | 'gone'>('pending');
  // A scene that has failed and then arrives isn't `finished` until it's
  // ready, but nothing should breathe meanwhile: its placeholder or still is up.
  const [finishedOnce, setFinishedOnce] = useState(false);
  if (finished && !finishedOnce) setFinishedOnce(true);
  const done = finished || finishedOnce || covered;
  useEffect(() => {
    // Kept on only if the visitor is looking at it already: its fade has passed
    // the delay and it's on screen. The animation's own clock says so; before
    // the stylesheet arrives there's no animation, and no opacity to trust. One
    // further down hides, so it shows only after its own time in view.
    // A demo carries two, and CSS hides the one that doesn't apply; either
    // one showing counts.
    const shimmers = [...(host.current?.querySelectorAll(`:scope > .${LOADING_REVEAL}`) ?? [])];
    const showing = shimmers.some(shimmer => {
      const faded = shimmer.getAnimations?.().some(animation => Number(animation.currentTime ?? 0) >= LOADING_DELAY_MS) ?? false;
      const box = shimmer.getBoundingClientRect();
      return faded && box.bottom > 0 && box.top < window.innerHeight;
    });
    setPhase(showing ? 'on' : 'idle');
  }, [host]);
  const [visible] = useInView(host, { enabled: enabled && phase === 'idle' });
  useEffect(() => {
    if (phase !== 'idle' || !enabled || done || !visible) return;
    const timer = setTimeout(() => setPhase('on'), LOADING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase, enabled, done, visible]);
  useEffect(() => {
    if (phase === 'on' && done) setPhase('leaving');
    if (phase === 'leaving' && !done) setPhase('on');
    if (phase === 'gone' && !done) setPhase('idle');
    if (phase !== 'leaving' || !done) return;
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
        <PlayerControls playing={playback.playing} paused={playback.paused || playback.resting} remaining={wholeSeconds(playback.remaining)} onToggle={playback.toggle} label={label} corner={scene.controlsCorner} />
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
  if (needs) failed = failed.filter(link => needs.includes((link.getAttribute('href') ?? '').split('#')[0] ?? ''));
  const results = await Promise.all(failed.map(restore));
  return results.every(Boolean);
}

/** Scenes whose code has loaded, by loader. A second player for the same scene mounts at once. */
const loaded = new WeakMap<SceneLoad, SceneDefinition>();

/**
 * Demos on screen fetch their code first. While one is fetching, a demo that's
 * only near the screen waits; once those fetches settle, the waiting ones all
 * load at once. On a slow phone link the demo a visitor is looking at gets the
 * whole pipe, and the ones a scroll away still load before the visitor gets
 * there. A demo holds the others only while it's on screen and fetching code,
 * never for its images, so one the visitor scrolled past, or a page they left,
 * holds nothing back.
 */
let onScreenFetches = 0;
const waitingForOnScreen = new Set<() => void>();

function onScreenFetchSettled() {
  onScreenFetches -= 1;
  if (onScreenFetches > 0) return;
  const waiting = [...waitingForOnScreen];
  waitingForOnScreen.clear();
  for (const attempt of waiting) attempt();
}

/** A scene's code and its stylesheets, or a rejection if either didn't arrive. */
async function loadScene(load: SceneLoad, priority: 'high' | 'low'): Promise<SceneDefinition> {
  const scene = await load(priority);
  if (!(await restoreFailedStylesheets(scene.id))) throw new Error('A stylesheet the scene needs failed to load.');
  return scene;
}

/**
 * Loads the scene once the host is within a screen of the viewport, demos on
 * screen first (above). A scene that already loaded on this visit, such as a
 * home card's hero on its project page, is there from the first render, so a
 * page change can show it right away. A new `load` doesn't reload; give
 * DemoPlayback a key per demo instead.
 *
 * A scene that fails keeps trying while the page is open: after a growing gap
 * while it's near the screen, and at once when it comes back near, the
 * connection returns or the tab shows again. `failed` turns on after the second
 * failure in a row, so a blip that the quick retry covers never shows the
 * label, and off again once the scene arrives.
 */
export function useSceneNearView(host: RefObject<HTMLDivElement | null>, load: SceneLoad) {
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
    let onScreen = false;
    let busy = false;
    let holding = false;
    let failures = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const release = () => {
      if (!holding) return;
      holding = false;
      onScreenFetchSettled();
    };
    const attempt = () => {
      waitingForOnScreen.delete(attempt);
      if (!alive || busy || !near || document.visibilityState === 'hidden') return;
      if (!onScreen && onScreenFetches > 0) {
        waitingForOnScreen.add(attempt);
        return;
      }
      busy = true;
      clearTimeout(retry);
      if (onScreen) {
        holding = true;
        onScreenFetches += 1;
      }
      const current = loadRef.current;
      loadScene(current, onScreen ? 'high' : 'low')
        .then(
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
        )
        .finally(release);
    };
    // A quarter of the frame showing counts as on screen, so a card peeking in
    // at the bottom doesn't go ahead of the hero above it. Made before the near
    // observer, whose first report would otherwise start the hero as off screen.
    const screenObserver = new IntersectionObserver(entries => {
      const latest = entries[entries.length - 1];
      if (!latest) return;
      onScreen = latest.isIntersecting && latest.intersectionRatio >= 0.25;
      if (!onScreen) return release();
      near = true;
      // A fetch that started while only near, or that left and came back,
      // holds the others from the moment it's on screen.
      if (busy && !holding) {
        holding = true;
        onScreenFetches += 1;
      }
      attempt();
    }, { threshold: [0, 0.25] });
    const nearObserver = new IntersectionObserver(entries => {
      near = entries[entries.length - 1]?.isIntersecting ?? near;
      if (!near) waitingForOnScreen.delete(attempt);
      attempt();
    }, { rootMargin: '100% 0px' });
    const onVisibility = () => attempt();
    const stop = () => {
      alive = false;
      clearTimeout(retry);
      release();
      waitingForOnScreen.delete(attempt);
      screenObserver.disconnect();
      nearObserver.disconnect();
      window.removeEventListener('online', attempt);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    screenObserver.observe(element);
    nearObserver.observe(element);
    window.addEventListener('online', attempt);
    document.addEventListener('visibilitychange', onVisibility);
    // Demos mount in page order, so one already on screen starts before the
    // ones below it report in.
    const box = element.getBoundingClientRect();
    if (box.height > 0 && (Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) / box.height >= 0.25) {
      onScreen = near = true;
      attempt();
    }
    return stop;
  }, [host]);
  return { scene, failed };
}

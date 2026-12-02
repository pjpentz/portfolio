import { useEffect, useRef, useState, type RefObject } from 'react';
import { DemoStage, type SceneDefinition } from '@portfolio/demo-engine/react';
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
  return (
    <div ref={host} className="demo-playback" data-player-host data-cached={cached || undefined}>
      {still && <DemoStill {...still} />}
      {scene && (frozen ? <Frozen scene={scene} /> : <Playing scene={scene} label={label} controls={controls} />)}
      {failed && placeholder && !still && <span className="media-frame-placeholder type-label-sm">{placeholder}</span>}
    </div>
  );
}

function Playing({ scene, label, controls }: { scene: SceneDefinition; label: string; controls: boolean }) {
  const settings = useOptionalDisplaySettings();
  // A home card that opened this page hands over its frame, and the hero carries on from it.
  const [startTime] = useState(() => takeHandoff(scene.id) ?? scene.startTime);
  useEffect(() => clearHandoff(scene.id), [scene.id]);
  const stage = useRef<HTMLDivElement>(null);
  const ready = useStageReady(stage);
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
function Frozen({ scene }: { scene: SceneDefinition }) {
  const settings = useOptionalDisplaySettings();
  const stage = useRef<HTMLDivElement>(null);
  const ready = useStageReady(stage);
  return (
    <div className="demo-playback-stage" data-ready={ready || undefined}>
      <div ref={stage} className="demo-playback-scene">
        <DemoStage scene={scene} time={scene.staticTime ?? scene.startTime ?? 0} theme={settings?.resolvedTheme ?? 'light'} hideCursor />
      </div>
    </div>
  );
}

/** How long to wait before trying a scene's code again. */
const RETRY_MS = 2000;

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

/**
 * Before a scene mounts: fetches again each of its stylesheets that failed, and
 * resolves whether they all came in. Vite counts a stylesheet as loaded once it
 * has asked for it, so after one fails, a retry or another scene that shares it
 * would arrive unstyled. On false the still (or the label) stays instead.
 */
export async function restoreFailedStylesheets(sceneId: string): Promise<boolean> {
  // A scene's import resolves only after its stylesheets settle, so one without
  // rules here failed: Chrome gives a failed stylesheet an empty sheet, not none.
  let failed = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter(link => link.getAttribute('href') && !hasRules(link));
  if (!failed.length) return true;
  const needs = await sceneStylesheets?.(sceneId).catch(() => undefined);
  if (needs) failed = failed.filter(link => needs.includes(link.getAttribute('href') ?? ''));
  const results = await Promise.all(failed.map(old => new Promise<boolean>(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = old.getAttribute('href') ?? '';
    link.addEventListener('load', () => {
      old.remove();
      resolve(true);
    }, { once: true });
    link.addEventListener('error', () => {
      link.remove();
      resolve(false);
    }, { once: true });
    document.head.append(link);
  })));
  return results.every(Boolean);
}

/** Scenes whose code has loaded, by loader. A second player for the same scene mounts at once. */
const loaded = new WeakMap<() => Promise<SceneDefinition>, SceneDefinition>();

/**
 * Loads the scene once the host is within a screen of the viewport. A scene
 * that already loaded on this visit, such as a home card's hero on its project
 * page, is there from the first render, so a page change can show it right
 * away. A new `load` doesn't reload; give DemoPlayback a key per demo instead.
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
    let retry: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      const current = loadRef.current;
      // A dropped connection gets one more try a moment later; browsers fetch a
      // failed module again rather than remembering the failure.
      const fail = (error: unknown) => {
        console.error('Demo failed to load', error);
        if (alive) setFailed(true);
      };
      const attempt = (retries: number) => {
        current().then(
          next => restoreFailedStylesheets(next.id).then(
            styled => {
              if (!styled) {
                fail(new Error('A stylesheet the scene needs failed to load.'));
                return;
              }
              loaded.set(current, next);
              if (alive) setScene(() => next);
            },
            fail,
          ),
          (error: unknown) => {
            if (retries > 0 && alive) retry = setTimeout(() => attempt(retries - 1), RETRY_MS);
            else fail(error);
          },
        );
      };
      attempt(1);
    }, { rootMargin: '100% 0px' });
    observer.observe(element);
    return () => {
      alive = false;
      clearTimeout(retry);
      observer.disconnect();
    };
  }, [host]);
  return { scene, failed };
}

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { DemoStage, useInView, useTabVisible, type SceneDefinition } from '@portfolio/demo-engine/react';
import { useReducedMotion } from '../behaviors/useMediaQuery.ts';
import { useOptionalDisplaySettings } from '../settings/DisplaySettings.tsx';
import { DemoLoading, useLoadingShimmer, useSceneNearView, useStillVisible, type SceneLoad } from './DemoPlayback.tsx';
import { DemoStill, type DemoStillProps } from './DemoStill.tsx';
import { HeroClock, type ClockRequest, type RestWindow } from './heroClock.ts';
import { handOff } from './handoff.ts';
import { useStageReady } from './useStageReady.ts';
import './hero-playback.css';

/**
 * How far the hero lifts on hover. A small product on a big card, like the
 * Saywave pill, takes the full lift; a card or mockup that fills more of it
 * moves more pixels for the same scale, so it takes a subtle one.
 */
export type HeroLift = 'full' | 'subtle';

export type HeroPlaybackProps = {
  /** Loads the scene's code, as the card nears the viewport. */
  load: SceneLoad;
  lift?: HeroLift;
  /** Shown in the frame if the scene's code fails to load. */
  placeholder?: string;
  /** The hero's opening frame, shown until the scene draws over it (DemoStill). */
  still?: DemoStillProps;
};

const NO_WINDOWS: readonly RestWindow[] = [];

/**
 * A project's hero inside its home card: decorative, with no controls and no
 * focus stop of its own. It plays while the card is on screen, like the
 * highlights (Patrick, October 9, 2026), and hovering lifts it toward the
 * visitor. Leaving the screen, hiding the tab or reduced motion stops it, and
 * reduced motion shows the still. Opening the card hands the current moment to
 * the project page, whose hero carries on from it.
 */
export function HeroPlayback({ load, lift = 'subtle', placeholder, still }: HeroPlaybackProps) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const { scene, failed } = useSceneNearView(host, load);
  const { visible: stillVisible, onLoad: onStillLoad } = useStillVisible(!!still);
  // A card has no player, so it never shows the loading pill: its still is
  // enough, and a card with nothing drawn yet breathes until one arrives.
  const loading = useLoadingShimmer(host, {
    enabled: true,
    finished: ready || failed,
    covered: stillVisible,
  });
  return (
    <div ref={host} className="hero-playback" data-lift={lift}>
      {loading && <DemoLoading phase={loading} />}
      {still && <DemoStill {...still} skip={ready} onLoad={onStillLoad} />}
      {scene && <Playing scene={scene} host={host} overStill={stillVisible} onReady={onReady} />}
      {failed && !scene && placeholder && !stillVisible && <span className="media-frame-placeholder type-label-sm">{placeholder}</span>}
    </div>
  );
}

function Playing({ scene, host, overStill, onReady }: { scene: SceneDefinition; host: RefObject<HTMLDivElement | null>; overStill: boolean; onReady: () => void }) {
  const settings = useOptionalDisplaySettings();
  const reduced = useReducedMotion() || forcedReducedMotion();
  const [visible] = useInView(host);
  const tabVisible = useTabVisible();
  const stage = useRef<HTMLDivElement>(null);
  // Hidden on its first frame until its images and fonts are in, so the still stays up meanwhile.
  const ready = useStageReady(stage, overStill);
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);
  const live = visible && tabVisible && !reduced && ready;
  // Leaving the screen, hiding the tab or reduced motion stops it at once:
  // nobody is watching it stop. Opening the card holds its frame (below), and
  // the clock stops with it.
  const [held, setHeld] = useState<number | null>(null);
  const request: ClockRequest = held !== null || !live ? 'stop' : 'play';
  const time = useHeroTime(scene.script.duration, scene.startTime ?? scene.staticTime, scene.restWindows ?? NO_WINDOWS, request);
  // The held frame is exactly the moment the project page's hero carries on from.
  const shown = held ?? (reduced ? scene.staticTime : time);
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);
  useEffect(() => {
    const card = host.current?.closest('a');
    if (!card) return;
    const open = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      setHeld(shownRef.current);
      handOff(scene.id, shownRef.current);
    };
    card.addEventListener('click', open);
    return () => card.removeEventListener('click', open);
  }, [host, scene.id]);

  return (
    <div ref={stage} className="hero-playback-stage" data-ready={ready || undefined}>
      <DemoStage scene={scene} time={shown} theme={settings?.resolvedTheme ?? 'light'} hideCursor />
    </div>
  );
}

/** The card's scene time, from a HeroClock driven by animation frames while it moves. */
function useHeroTime(duration: number, start: number, restWindows: readonly RestWindow[], request: ClockRequest) {
  const [clock] = useState(() => new HeroClock(duration, start));
  const [time, setTime] = useState(start);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    clock.windows = restWindows;
  }, [clock, restWindows]);

  useEffect(() => {
    const needsFrames = clock.request(request, performance.now());
    setTime(clock.time);
    setRunning(needsFrames);
  }, [clock, request]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last: number | undefined;
    const tick = (now: number) => {
      if (last !== undefined) {
        const more = clock.tick(now, (now - last) / 1000);
        setTime(clock.time);
        if (!more) {
          setRunning(false);
          return;
        }
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [clock, running]);

  return time;
}

/** ?motion=reduce shows the reduced-motion still, as in the studio's player. */
const forcedReducedMotion = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('motion') === 'reduce';

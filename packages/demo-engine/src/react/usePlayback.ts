import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useTabVisible } from './visibility.ts';

type Options = {
  duration: number;
  /**
   * Where the first play begins. Later loops start at 0. See SceneDefinition's
   * `startTime`.
   */
  startTime?: number;
  /** Pose shown when reduced motion is preferred and the visitor has not pressed play. */
  staticTime: number;
  /** Play and pause with visibility, like the portfolio's highlight videos. */
  autoplay?: boolean;
  loop?: boolean;
  /** Start paused (used by the studio). */
  initiallyPaused?: boolean;
  /** Playback speed, for reviewing motion slowly. */
  rate?: number;
  /**
   * Holds playback from outside without touching the visitor's own choice, for
   * a cap on how many demos run at once. Play doesn't lift it; the host does.
   */
  hold?: boolean;
};

/**
 * Drives a scene's clock with requestAnimationFrame.
 *  - Resumes when 65% of the stage is visible and pauses at 25% or less; the gap
 *    prevents flicker at one boundary. A stage larger than the window counts as
 *    fully visible once it fills the window. Also pauses while the tab is hidden.
 *  - An explicit pause is the visitor's and survives scrolling away and back.
 *  - An explicit play starts at once, whatever the visibility; scrolling away
 *    still pauses it.
 *  - The first play begins at `startTime`; every loop after it starts at 0.
 *  - Reduced motion shows `staticTime` until the visitor presses play.
 *  - `hold` pauses from outside until the host lifts it, whatever the visitor presses.
 */
export function usePlayback({ duration, startTime = 0, staticTime, autoplay = true, loop = true, initiallyPaused = false, rate = 1, hold = false }: Options) {
  const ref = useRef<HTMLDivElement>(null);
  const leadIn = hasLeadIn(duration, startTime);
  const [clock, setClock] = useState({ time: startTime, intro: leadIn });
  const { time } = clock;
  const [paused, setPaused] = useState(initiallyPaused);
  const [visible, setVisible] = useInView(ref, { enabled: autoplay, initial: !autoplay });
  const tabVisible = useTabVisible();
  const [reduced, setReduced] = useState(false);
  const [userStarted, setUserStarted] = useState(false);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const forced = new URLSearchParams(window.location.search).get('motion') === 'reduce';
    const update = () => {
      const next = media.matches || forced;
      setReduced(next);
      if (next) {
        setClock({ time: staticTime, intro: false });
        setUserStarted(false);
      }
    };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [staticTime]);

  const playing = !paused && visible && tabVisible && (!reduced || userStarted) && !hold;

  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    let frame = 0;
    const tick = (now: number) => {
      if (last !== undefined) {
        // Cap the step so a stalled frame never skips a whole beat.
        const delta = Math.min((now - last) / 1000, 0.1) * rate;
        setClock(({ time: t, intro }) => {
          const next = t + delta;
          if (loop) return next >= duration ? { time: next % duration, intro: false } : { time: next, intro };
          if (next >= duration) setPaused(true);
          return { time: Math.min(next, duration), intro };
        });
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, loop, rate]);

  const play = useCallback(() => {
    setUserStarted(true);
    setPaused(false);
    setVisible(true);
  }, []);
  const pause = useCallback(() => setPaused(true), []);

  return {
    ref,
    time,
    /** Seconds until the loop ends; during the opening, until the first full loop ends (openingRemaining). */
    remaining: duration - time + (clock.intro ? duration : 0),
    playing,
    paused,
    visible,
    reduced,
    /** Reduced motion is active and the visitor has not asked for motion. */
    resting: reduced && !userStarted,
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    replay: () => {
      setClock({ time: startTime, intro: leadIn });
      play();
    },
    /** Jump to a time and hold there. */
    seek: (t: number) => {
      setClock({ time: Math.max(0, Math.min(t, duration)), intro: false });
      setPaused(true);
    },
  };
}

/**
 * Only a lead-in near the end of the timeline (past the halfway mark, such as
 * gummygrab-capture's return beat) adds a full loop to `remaining`; scenes
 * whose opening pose sits right near 0 simply count down their single loop.
 */
const hasLeadIn = (duration: number, startTime: number) => startTime > duration / 2;

/** The seconds usePlayback's `remaining` opens on, for a player that shows them before its scene arrives. */
export function openingRemaining(duration: number, startTime = 0): number {
  return duration - startTime + (hasLeadIn(duration, startTime) ? duration : 0);
}

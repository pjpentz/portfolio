import { useCallback, useEffect, useId } from 'react';
import { usePlayback } from '@portfolio/demo-engine/react';
import { usePlaybackCoordinator } from './PlaybackCoordinator.tsx';

/**
 * One demo's playback: the engine's rules (in view, visible tab, reduced
 * motion) plus the coordinator's limit. `toggle` is the demo's Play and Pause.
 */
export function useCoordinatedPlayback({ duration, startTime, staticTime, hold = false }: { duration: number; startTime?: number; staticTime: number; hold?: boolean }) {
  const id = useId();
  const { want, prioritize, allowed } = usePlaybackCoordinator();
  const playback = usePlayback({ duration, startTime, staticTime, hold: hold || !allowed(id) });
  const wants = playback.visible && !playback.paused;
  useEffect(() => {
    want(id, wants);
  }, [want, id, wants]);
  // Leaving the queue is separate from wanting to play. A cleanup on `wants`
  // would run as Play flips it to true and drop the place Play just took.
  useEffect(() => () => want(id, false), [want, id]);
  const { playing, pause, play } = playback;
  const toggle = useCallback(() => {
    if (playing) pause();
    else {
      // Takes a place inside the limit; the demo it displaces holds.
      prioritize(id);
      play();
    }
  }, [playing, pause, play, prioritize, id]);
  return { ...playback, toggle };
}

import { useEffect, useSyncExternalStore } from 'react';
import { music } from './music.ts';

/**
 * Whether Music is on, and the toggle a click calls. Synthesized music stops when
 * the page is hidden: its bars are scheduled from page timers, which background
 * tabs slow down, and a visitor turns it back on when they return. Recorded tracks
 * keep playing, like any music player's.
 */
export function useMusic() {
  const on = useSyncExternalStore(music.subscribe, () => music.on, () => false);
  useEffect(() => {
    const hidden = () => { if (document.hidden && !music.recorded) music.stop(); };
    document.addEventListener('visibilitychange', hidden);
    return () => document.removeEventListener('visibilitychange', hidden);
  }, []);
  return { on, toggle: () => music.click(!music.on) };
}

/** The genre Music plays when it's on. */
export const useMusicGenre = () => useSyncExternalStore(music.subscribe, () => music.chosen, () => music.chosen);

/** The recorded track playing, or the last one played. */
export const useNowPlaying = () => useSyncExternalStore(music.subscribeNowPlaying, () => music.nowPlaying, () => null);

/**
 * Whether the home hero's display controls are on screen. The display rail waits
 * while they are, so there's always a way to stop the music and never two sets of
 * controls at once.
 */
let controlsInView = false;
const listeners = new Set<() => void>();
export function setDisplayControlsInView(inView: boolean) {
  if (inView === controlsInView) return;
  controlsInView = inView;
  listeners.forEach(listener => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const useDisplayControlsInView = () => useSyncExternalStore(subscribe, () => controlsInView, () => false);

import { useSyncExternalStore } from 'react';

/**
 * The page's chrome: the header steps aside while a visitor reads down the page and
 * comes back as soon as they scroll up, the way a reader reaching for navigation
 * does. `top` is whether the page is at its top, where the header sits on the page
 * with nothing behind it and the display rail waits on narrow pages. One scroll
 * listener serves every component that asks, and it reads at most once a frame.
 */
export type Chrome = { top: boolean; shown: boolean };

/** Pixels of travel in one direction before the chrome hides or shows, so a jittery trackpad doesn't flicker it. */
const SLACK = 8;

let state: Chrome = { top: true, shown: true };
let lastY = 0;
let turnY = 0;
let frame = 0;
const listeners = new Set<() => void>();

function read() {
  frame = 0;
  const y = Math.max(0, window.scrollY);
  const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--layout-header-height')) || 64;
  const top = y <= 0;
  let shown = state.shown;
  // Where the current direction of travel began.
  if ((y > lastY) !== (lastY > turnY)) turnY = lastY;
  if (y <= header) shown = true;
  else if (y > turnY + SLACK) shown = false;
  else if (y < turnY - SLACK) shown = true;
  lastY = y;
  if (top !== state.top || shown !== state.shown) {
    state = { top, shown };
    listeners.forEach(listener => listener());
  }
}

const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    lastY = turnY = Math.max(0, window.scrollY);
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

const AT_REST: Chrome = { top: true, shown: true };

/** Whether the page is at its top, and whether the chrome is showing. Prerendered at rest. */
export const useChrome = () => useSyncExternalStore(subscribe, () => state, () => AT_REST);

/**
 * Whether the After hours room is on screen. The display rail takes the room's
 * dark look over it.
 */
let roomInView = false;
const roomListeners = new Set<() => void>();
export function setRoomInView(inView: boolean) {
  if (inView === roomInView) return;
  roomInView = inView;
  roomListeners.forEach(listener => listener());
}
const subscribeRoom = (listener: () => void) => {
  roomListeners.add(listener);
  return () => { roomListeners.delete(listener); };
};
export const useRoomInView = () => useSyncExternalStore(subscribeRoom, () => roomInView, () => false);

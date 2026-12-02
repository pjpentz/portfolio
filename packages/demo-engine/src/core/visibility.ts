import type { Rect } from './math.ts';

/** A demo starts once this share of it is on screen. */
export const PLAY_AT = 0.65;
/** It pauses at this share or less. The gap prevents flicker at one boundary. */
export const PAUSE_AT = 0.25;

/**
 * How much of an element is on screen, out of what could be. An element taller
 * or wider than the viewport can never be fully visible, so it counts as fully
 * visible once it fills the viewport in that direction.
 */
export function visibleShare(element: Rect, visible: Rect, viewport: Rect): number {
  const width = Math.min(element.width, viewport.width);
  const height = Math.min(element.height, viewport.height);
  if (width <= 0 || height <= 0) return 0;
  return Math.min(1, (visible.width * visible.height) / (width * height));
}

/** Applies the play and pause thresholds, keeping the current state in between. */
export function nextVisible(current: boolean, share: number): boolean {
  if (share >= PLAY_AT) return true;
  if (share <= PAUSE_AT) return false;
  return current;
}

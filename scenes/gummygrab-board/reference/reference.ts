import type { Point } from '@portfolio/demo-engine';
import data from './reference.json';

/**
 * Clicks and cursor points read by hand from create-board.mp4's frames, in its
 * seconds. There is no FocuSee project for this take, so treat them as approximate.
 */
export const reference = {
  data,
  /** The recorded area is the world at 1×. */
  toWorld: (p: Point): Point => p,
};

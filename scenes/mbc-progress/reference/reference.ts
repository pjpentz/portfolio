import type { Point } from '@portfolio/demo-engine';
import { PAGE } from '../src/script.ts';
import data from './reference.json';

/**
 * Clicks and cursor points read by hand from the 10 fps recording's frames, in
 * its seconds. There are no recorder logs, so treat them as approximate.
 */
export const reference = {
  data,
  /** The recording shows the 1440 × 900 prototype at 880 × 550; the page sits at PAGE in the world. */
  toWorld: (p: Point): Point => ({ x: PAGE.x + p.x * (1440 / 880), y: PAGE.y + p.y * (900 / 550) }),
};

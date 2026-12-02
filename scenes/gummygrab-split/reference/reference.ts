import type { Point } from '@portfolio/demo-engine';
import data from './reference.json';

/**
 * FocuSee logs for asset-source-files/gummygrab/split-shots, in export seconds.
 * Regenerate with: node tools/focusee-import.ts <project.focusee> <this folder>/reference.json
 * The scene is a shortened flow, so only the popup clicks line up with the world.
 */
export const reference = {
  data,
  /** Recorded screen points to world pixels. Calibrated on the popup's top-left (763, 214). */
  toWorld: (p: Point): Point => ({ x: p.x + 478, y: p.y - 126 }),
};

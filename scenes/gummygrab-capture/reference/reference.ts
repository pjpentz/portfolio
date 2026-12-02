import type { Point } from '@portfolio/demo-engine';
import data from './reference.json';

/**
 * FocuSee logs for asset-source-files/gummygrab/capture-shot, in export seconds.
 * Regenerate with: node tools/focusee-import.ts <project.focusee> <this folder>/reference.json
 */
export const reference = {
  data,
  /** Recorded screen points to world pixels. Calibrated on the popup's top-left (1282, 138). */
  toWorld: (p: Point): Point => ({ x: p.x - 41, y: p.y - 50 }),
};

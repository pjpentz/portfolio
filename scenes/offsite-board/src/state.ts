import { clamp01, cubicBezier, type Point } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { COVER_OFF, STORY_CARD, script } from './script.ts';

const enter = cubicBezier(...motionTokens.easing.enter.value);
const since = (id: string, t: number) => t - script.time(id);
const cleared = (t: number) => clamp01(since('clear', t) / 0.6);

/**
 * The cover over the story: held on the canvas, then dragged off with the
 * cursor while the mouse is down, as FigJam moves an object, and set back
 * over the story while the camera is away at the loop. `grab` is where the
 * cursor pressed it, so the cover keeps that point under the cursor.
 */
export function coverAt(t: number, cursor: Point | null, grab: Point | null): { offset: Point; dragging: boolean } {
  const down = script.time('drag'), up = script.time('drag.end');
  if (t < down || cleared(t) >= 1) return { offset: { x: 0, y: 0 }, dragging: false };
  if (t < up) {
    // While the studio measures there's no cursor: the cover is still where it was pressed.
    if (!cursor || !grab) return { offset: { x: 0, y: 0 }, dragging: true };
    return { offset: { x: cursor.x - grab.x, y: cursor.y - grab.y }, dragging: true };
  }
  return { offset: COVER_OFF, dragging: false };
}

/** The dropped cover fades out as the camera leaves for the wall, and back in as it returns, so it never sits in another shot. */
export function coverOpacity(t: number): number {
  const out = clamp01(since('toWall', t) / 0.5);
  return out > 0 && cleared(t) <= 0 ? 1 - enter(out) : cleared(t) > 0 ? enter(cleared(t)) : 1;
}

/** The story under the cover, shown once it's uncovered. */
export const STORY_RECT = STORY_CARD;

/** The takeaways landing on the wall one by one, as stickies do when they're pasted in. */

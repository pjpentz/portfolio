import type { Point } from '@portfolio/demo-engine';
import type { StudioReference } from './scenes.ts';

/**
 * Where the recorded cursor was at t, in world pixels. The log only records
 * movement, so the cursor holds its last logged position; null before the first.
 */
export function referenceCursorAt(reference: StudioReference, t: number): Point | null {
  const moves = reference.data.moves;
  let low = 0;
  let high = moves.length - 1;
  let found = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if ((moves[mid]?.[0] ?? Infinity) <= t) {
      found = mid;
      low = mid + 1;
    } else high = mid - 1;
  }
  const move = moves[found];
  return move ? reference.toWorld({ x: move[1] ?? 0, y: move[2] ?? 0 }) : null;
}

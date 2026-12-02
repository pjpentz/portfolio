import type { Script } from './timeline.ts';

// Hover that follows the script instead of the measured layout. `hoveredAt` and
// `hoverAmount` read where the cursor is; these read when its moves land, for
// UI that needs to know how long ago hover changed (a product's fade-in
// starts at the change, not at 0).

/** A stretch of scene time, from `on` up to but not including `off`. */
export type HoverWindow = readonly [on: number, off: number];

/**
 * Whether something is on, and for how many seconds it has been in that state.
 * `since` is Infinity when it has always been so, which settles every fade.
 */
export type Toggle = { on: boolean; since: number };

/** A control lights up this many seconds before the cursor's move lands on it. */
export const HOVER_LEAD = 0.1;
/** It lets go this many seconds after the next move starts. */
export const HOVER_LAG = 0.04;

/**
 * The state at t of something that is on inside the given windows, listed in
 * time order. Before the first window it has always been off.
 */
export function toggleAt(windows: readonly HoverWindow[], t: number): Toggle {
  let since = Infinity;
  for (const [on, off] of windows) {
    if (t >= on && t < off) return { on: true, since: t - on };
    if (t >= off) since = t - off;
  }
  return { on: false, since };
}

/**
 * Hover that follows intent, like the engine's own: a control lights up as the
 * cursor settles on it and lets go as the cursor leaves for the next one. Each
 * window opens `lead` seconds before a move to the target lands and closes
 * `lag` seconds after the next move starts.
 */
export function hoverTracker(script: Script, { lead = HOVER_LEAD, lag = HOVER_LAG }: { lead?: number; lag?: number } = {}) {
  const moves = script.ofKind('move');
  const cache = new Map<string, HoverWindow[]>();
  const windowsOf = (target: string): HoverWindow[] => {
    let windows = cache.get(target);
    if (!windows) {
      windows = moves.flatMap((move, i) => (move.target === target ? [[Math.max(move.start, move.end - lead), (moves[i + 1]?.start ?? Infinity) + lag] as const] : []));
      cache.set(target, windows);
    }
    return windows;
  };
  return {
    /** The hover state of a target at scene time t. */
    at: (target: string, t: number): Toggle => toggleAt(windowsOf(target), t),
    /** The target's hover windows, for scenes that adjust one. */
    windows: windowsOf,
  };
}

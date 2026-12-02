import { smooth, type Ease } from './ease.ts';
import { anchorPoint, area, clamp01, contains, distance, mixPoint, type Point, type Rect } from './math.ts';
import type { Script } from './timeline.ts';

export type CursorShape = string;
export type CursorImage = { src: string; width: number; height: number; hotspot: Point };
export type CursorSet = Record<CursorShape, CursorImage>;

/**
 * A [data-target] element measured in world coordinates. `layer` comes from the
 * nearest [data-layer] ancestor: popups and menus sit above the page they cover.
 * `modal` targets (data-modal) are open menus: while one exists, nothing below its
 * layer takes hover, even outside its bounds.
 */
export type TargetBox = { rect: Rect; cursor?: CursorShape; layer: number; modal?: boolean };
/** Every target's position at one moment of the timeline. */
export type Snapshot = { t: number; targets: Record<string, TargetBox> };
/** Snapshots sorted by time. Produced by rendering the scene at probeTimes(). */
export type Layout = Snapshot[];

/**
 * Moments whose layout the cursor depends on: each arrival, each click, and
 * the edges of spans and typing (where rows appear, menus open, popups close).
 */
export function probeTimes(script: Script): number[] {
  // Exact step times: rounding could land a probe just before a click releases
  // and measure the old layout (a menu that has already closed).
  const times = new Set<number>([0]);
  const add = (t: number) => times.add(t);
  for (const step of script.steps) {
    if (step.kind === 'move') add(step.end);
    else if (step.kind !== 'camera') {
      add(step.start);
      add(step.end);
    }
  }
  return [...times].filter(t => t <= script.duration).sort((a, b) => a - b);
}

export function snapshotAt(layout: Layout, t: number): Snapshot {
  let found = layout[0];
  for (const snapshot of layout) {
    if (snapshot.t <= t + 1e-6) found = snapshot;
    else break;
  }
  if (!found) throw new Error('Empty layout');
  return found;
}

export type CursorStart = { target: string; anchor?: Point } | { point: Point };
/** One move: where it starts and lands, and the targets it leaves and heads for. */
type Segment = { start: number; end: number; from: Point; to: Point; ease: Ease; arc: number; leaving?: string; heading: string };
export type CursorPath = { initial: Point; segments: Segment[]; missing: string[] };

/** Resolves every move() to a world point, measured where the target sits on arrival. */
export function buildCursorPath(script: Script, layout: Layout, start: CursorStart): CursorPath {
  const missing: string[] = [];
  const resolve = (target: string, t: number, anchor?: Point) => {
    const box = snapshotAt(layout, t).targets[target];
    if (!box) missing.push(`${target} @ ${t.toFixed(2)}s`);
    return box ? anchorPoint(box.rect, anchor) : undefined;
  };
  const initial = ('point' in start ? start.point : resolve(start.target, 0, start.anchor)) ?? { x: 0, y: 0 };
  const segments: Segment[] = [];
  let previous = initial;
  let leaving = 'target' in start ? start.target : undefined;
  for (const move of script.ofKind('move')) {
    const to = resolve(move.target, move.end, move.anchor) ?? previous;
    segments.push({ start: move.start, end: move.end, from: previous, to, ease: move.ease, arc: move.arc, leaving, heading: move.target });
    previous = to;
    leaving = move.target;
  }
  return { initial, segments, missing };
}

/** The move in progress at t, if the cursor is travelling. */
export function activeSegment(path: CursorPath, t: number): Segment | undefined {
  return path.segments.find(s => t > s.start && t < s.end);
}

export function cursorPosition(path: CursorPath, t: number): Point {
  let segment: Segment | undefined;
  for (const s of path.segments) {
    if (s.start <= t) segment = s;
    else break;
  }
  if (!segment) return path.initial;
  if (t >= segment.end || segment.end <= segment.start) return segment.to;
  const p = segment.ease((t - segment.start) / (segment.end - segment.start));
  const base = mixPoint(segment.from, segment.to, p);
  const length = distance(segment.from, segment.to);
  if (length === 0 || segment.arc === 0) return base;
  // A parabolic bow perpendicular to travel; hands rarely move in straight lines.
  const bow = segment.arc * length * 4 * p * (1 - p);
  const nx = -(segment.to.y - segment.from.y) / length;
  const ny = (segment.to.x - segment.from.x) / length;
  return { x: base.x + nx * bow, y: base.y + ny * bow };
}

/**
 * Targets under the cursor, innermost first. Only the topmost layer counts, so a
 * menu hides the fields beneath it the way it would in a browser.
 */
export function targetsUnder(layout: Layout, point: Point, t: number): string[] {
  const { targets } = snapshotAt(layout, t);
  const boxes = Object.values(targets);
  const floor = Math.max(-Infinity, ...boxes.filter(box => box.modal).map(box => box.layer));
  const under = Object.entries(targets).filter(([, box]) => box.layer >= floor && contains(box.rect, point));
  if (under.length === 0) return [];
  const top = Math.max(...under.map(([, box]) => box.layer));
  return under
    .filter(([, box]) => box.layer === top)
    .sort(([, a], [, b]) => area(a.rect) - area(b.rect))
    .map(([name]) => name);
}

/** Like the OS: the innermost element with a cursor style decides the shape. */
export function shapeUnder(layout: Layout, point: Point, t: number, fallback: CursorShape = 'arrow'): CursorShape {
  const { targets } = snapshotAt(layout, t);
  for (const name of targetsUnder(layout, point, t)) {
    const cursor = targets[name]?.cursor;
    if (cursor) return cursor;
  }
  return fallback;
}

/**
 * Targets showing hover at t. While the cursor travels, only the target it is
 * leaving and the one it is heading for react; controls it merely crosses stay
 * still, as a viewer reads a hover as intent. At rest, everything under it.
 */
export function hoveredAt(layout: Layout, path: CursorPath, t: number): string[] {
  const under = targetsUnder(layout, cursorPosition(path, t), t);
  const move = activeSegment(path, t);
  if (!move) return under;
  return under.filter(name => name === move.heading || name === move.leaving);
}

/**
 * A stretch the hand is on the mouse, from `on` to `off`. The cursor fades out
 * after `off`, unless a keystroke ends the stretch: pass 'key' and it hides at
 * `off` itself, as macOS hides the pointer the moment you type.
 */
export type CursorWindow = readonly [on: number, off: number, end?: 'fade' | 'key'];

/** 0 to 1 over `seconds`, eased. A zero length is a cut: 1 from the start on. */
const ramp = (elapsed: number, seconds: number) => (seconds > 0 ? smooth(clamp01(elapsed / seconds)) : elapsed >= 0 ? 1 : 0);

/**
 * A scene's `cursorOpacity` from the stretches the hand is on the mouse: in over
 * `fadeIn` seconds at each start, out over `fadeOut` seconds after each end.
 * Outside them the cursor is hidden, the way macOS hides it while you talk or
 * type. A stretch that ends at a keystroke ends with no fade.
 */
export function cursorShown(windows: readonly CursorWindow[], t: number, fadeIn = 0.15, fadeOut = 0.3): number {
  let opacity = 0;
  for (const [on, off, end] of windows) {
    if (t < on) continue;
    const gone = end === 'key' ? (t >= off ? 1 : 0) : ramp(t - off, fadeOut);
    opacity = Math.max(opacity, ramp(t - on, fadeIn) * (1 - gone));
  }
  return opacity;
}

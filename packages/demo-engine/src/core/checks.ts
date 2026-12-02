import { cameraAt, type Shots } from './camera.ts';
import { activeSegment, cursorPosition, hoveredAt, snapshotAt, type CursorPath, type Layout } from './cursor.ts';
import { contains, distance, type Size } from './math.ts';
import type { Script } from './timeline.ts';

// Automated review checks. The studio shows these so a scene can be judged
// without reading the console; each is a pure function of the built scene.

export type ClickCheck = { id: string; target: string; time: number; lands: boolean; moving: boolean };

/**
 * Every click: the cursor must be resting (not mid-move) and its hotspot must sit
 * inside the clicked target at mouse down.
 */
export function checkClicks(script: Script, layout: Layout, path: CursorPath): ClickCheck[] {
  return script.ofKind('click').map(click => {
    const point = cursorPosition(path, click.start);
    const box = snapshotAt(layout, click.start).targets[click.target];
    const moving = Boolean(activeSegment(path, click.start));
    return { id: click.id, target: click.target, time: click.start, lands: Boolean(box && contains(box.rect, point)), moving };
  });
}

export type HoverSpan = { target: string; start: number; end: number };

/**
 * Each stretch of time a target that declares a cursor (a control that can show
 * hover) is hovered, sampled at 60 fps. Transit hovers are already suppressed, so
 * a short span here is a real flash: the cursor clipping the edge of its origin
 * or destination, or a layout change sliding a control under a resting cursor.
 * With `controlsOnly` false it lists every target, for hover that fades.
 */
export function hoverSpans(script: Script, layout: Layout, path: CursorPath, fps = 60, controlsOnly = true): HoverSpan[] {
  const spans: HoverSpan[] = [];
  const open = new Map<string, number>();
  const frames = Math.ceil(script.duration * fps);
  for (let i = 0; i <= frames; i++) {
    const t = Math.min(i / fps, script.duration);
    const { targets } = snapshotAt(layout, t);
    const under = new Set(hoveredAt(layout, path, t).filter(name => !controlsOnly || targets[name]?.cursor));
    for (const [name, start] of open) {
      if (!under.has(name)) {
        spans.push({ target: name, start, end: t });
        open.delete(name);
      }
    }
    for (const name of under) if (!open.has(name)) open.set(name, t);
  }
  for (const [name, start] of open) spans.push({ target: name, start, end: script.duration });
  return spans.sort((a, b) => a.start - b.start);
}

/**
 * How hovered a target is at time t, 0..1: rising over `fadeIn` from when the
 * hover began and falling over `fadeOut` after it ended. For hover the product
 * fades rather than switches, such as a chart's tooltip.
 */
export function hoverAmount(spans: readonly HoverSpan[], t: number, fadeIn: number, fadeOut = fadeIn): number {
  let amount = 0;
  for (const span of spans) {
    if (t < span.start) continue;
    const rise = fadeIn > 0 ? Math.min(1, (t - span.start) / fadeIn) : 1;
    const fall = t <= span.end ? 1 : fadeOut > 0 ? Math.max(0, 1 - (t - span.end) / fadeOut) : 0;
    amount = Math.max(amount, Math.min(rise, fall));
  }
  return amount;
}

export type SeamCheck = { cursorPx: number; cameraScale: number; cameraPx: number };

/** How far the cursor and camera move across the loop point. All zeros is seamless. */
export function loopSeam(script: Script, shots: Shots, stage: Size, path: CursorPath, initialShot: string): SeamCheck {
  const end = script.duration - 1e-6;
  const a = cameraAt(script, shots, stage, 0, initialShot).view;
  const b = cameraAt(script, shots, stage, end, initialShot).view;
  return {
    cursorPx: distance(cursorPosition(path, 0), cursorPosition(path, end)),
    cameraScale: Math.abs(a.scale - b.scale),
    cameraPx: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

/** Largest cursor jump between consecutive frames, in world pixels, and when it happens. */
export function largestCursorStep(script: Script, path: CursorPath, fps = 60): { px: number; at: number } {
  let px = 0;
  let at = 0;
  let previous = cursorPosition(path, 0);
  for (let i = 1; i <= Math.ceil(script.duration * fps); i++) {
    const t = Math.min(i / fps, script.duration - 1e-6);
    const point = cursorPosition(path, t);
    const step = distance(previous, point);
    if (step > px) {
      px = step;
      at = t;
    }
    previous = point;
  }
  return { px, at };
}

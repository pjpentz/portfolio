export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const clamp01 = (n: number) => clamp(n, 0, 1);
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const mixPoint = (a: Point, b: Point, p: number): Point => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) });
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export const contains = (r: Rect, p: Point) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
export const area = (r: Rect) => r.width * r.height;

/** A point inside a rect. Anchor 0..1 on each axis; 0.5, 0.5 is the center. */
export const anchorPoint = (r: Rect, anchor: Point = { x: 0.5, y: 0.5 }): Point => ({
  x: r.x + r.width * anchor.x,
  y: r.y + r.height * anchor.y,
});

/** Smallest rect containing all the given rects, grown by pad on every side. */
export function union(rects: Rect[], pad = 0): Rect {
  const x = Math.min(...rects.map(r => r.x)) - pad;
  const y = Math.min(...rects.map(r => r.y)) - pad;
  const right = Math.max(...rects.map(r => r.x + r.width)) + pad;
  const bottom = Math.max(...rects.map(r => r.y + r.height)) + pad;
  return { x, y, width: right - x, height: bottom - y };
}

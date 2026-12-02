/** A point in a chart's own pixel space. */
export type ChartPoint = { x: number; y: number };

/**
 * An SVG path through the points as a Catmull-Rom spline, the smooth curve
 * SimplePractice's measure charts draw: rounded peaks and dips, passing through
 * every check-in. Between two equal neighbours it can bow slightly, as the
 * charts in Patrick's Figma do.
 */
export function smoothPath(points: readonly ChartPoint[]): string {
  const first = points[0];
  if (!first) return '';
  let d = `M${first.x},${first.y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i] as ChartPoint;
    const p1 = points[i] as ChartPoint;
    const p2 = points[i + 1] as ChartPoint;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${c1.x},${c1.y},${c2.x},${c2.y},${p2.x},${p2.y}`;
  }
  return d;
}

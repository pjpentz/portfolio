import type { CSSProperties } from 'react';
import { clamp01, cubicBezier } from '@portfolio/demo-engine';
import { formatValue } from './Chart.tsx';

// A donut with its legend on the right. The tool's own Pie Chart is a full
// Recharts pie (ChartCard.tsx: outerRadius 100, legend underneath). The
// shipped reports use a donut with the leading share in its hole, its legend
// dot beside the label, so this keeps the tool's radius and colors and draws
// that donut.

export type DonutSlice = { name: string; value: number; color: string };

export type DonutProps = {
  slices: readonly DonutSlice[];
  width: number;
  /** The tool's chart area is 264 px. */
  height?: number;
  /** What the hole calls the largest slice, such as "New" for "New clients". */
  centerLabel?: string;
  /** Seconds since the chart was drawn: the ring sweeps round over 1.5 s, as Recharts' Pie does. Omit for a settled chart. */
  age?: number;
  style?: CSSProperties;
};

const ease = cubicBezier(0.25, 0.1, 0.25, 1);
const APPEAR = 1.5;
const OUTER = 100;
const INNER = 68;
const SIZE = OUTER * 2 + 4;

/** A point on a circle, clockwise from 12 o'clock. */
const at = (r: number, angle: number) => ({ x: SIZE / 2 + r * Math.sin(angle), y: SIZE / 2 - r * Math.cos(angle) });

/** One slice of the ring, from one angle to another, clockwise. */
function arc(from: number, to: number): string {
  const sweep = Math.min(to - from, Math.PI * 2 - 1e-4);
  const end = from + sweep;
  const large = sweep > Math.PI ? 1 : 0;
  const o0 = at(OUTER, from);
  const o1 = at(OUTER, end);
  const i1 = at(INNER, end);
  const i0 = at(INNER, from);
  return `M${o0.x},${o0.y}A${OUTER},${OUTER} 0 ${large} 1 ${o1.x},${o1.y}L${i1.x},${i1.y}A${INNER},${INNER} 0 ${large} 0 ${i0.x},${i0.y}Z`;
}

export function Donut({ slices, width, height = 264, centerLabel, age = Infinity, style }: DonutProps) {
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const drawn = ease(clamp01(age / APPEAR)) * Math.PI * 2;
  const largest = slices.reduce<DonutSlice | undefined>((best, s) => (!best || s.value > best.value ? s : best), undefined);

  let start = 0;
  const paths = slices.map(s => {
    const from = start;
    start += (s.value / total) * Math.PI * 2;
    const to = Math.min(start, drawn);
    return to > from ? <path key={s.name} d={arc(from, to)} fill={s.color} /> : null;
  });

  return (
    <div className="cb-chart cb-donut" style={{ width, height, ...style }}>
      <div className="cb-donut-ring" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">{paths}</svg>
        {largest && (
          <div className="cb-donut-center">
            <span className="cb-donut-share">{Math.round((largest.value / total) * 100)}%</span>
            <span className="cb-donut-label">
              <span className="cb-legend-dot" style={{ background: largest.color }} />
              {centerLabel ?? largest.name}
            </span>
          </div>
        )}
      </div>
      <div className="cb-donut-legend">
        {slices.map(s => (
          <span key={s.name} className="cb-donut-key">
            <span className="cb-legend-dot" style={{ background: s.color }} />
            <span className="cb-donut-name">{s.name}</span>
            <span className="cb-donut-value">{formatValue(s.value)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

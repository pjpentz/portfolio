import type { CSSProperties } from 'react';
import { clamp01, cubicBezier } from '@portfolio/demo-engine';

// The tool's charts are Recharts 2.15 (ChartCard.tsx). Scenes can't run
// Recharts, so this draws the same SVG by hand: its margins, 60 px value axis,
// dashed grid, nice ticks, band and point scales, monotone curves and legend,
// and its appear animation (bars grow over 0.4 s, lines draw over 1.5 s, dots
// arrive when a line is done), all on CSS's `ease`.

export type LineStyle = 'solid-filled' | 'dashed' | 'dotted';
export type ChartSeries = {
  name: string;
  values: readonly number[];
  /** Any CSS color, usually one of the --cb-* chart variables. */
  color: string;
  /** In a bar chart, drawn as a line instead: goals. */
  line?: boolean;
  /** How a line is drawn. The tool's default for a first line is solid with dots. */
  style?: LineStyle;
};
export type ChartKind = 'line' | 'bar' | 'stacked' | 'horizontal';
export type ValueFormat = 'number' | 'percentage' | 'currency';

export type ChartProps = {
  kind: ChartKind;
  categories: readonly string[];
  series: readonly ChartSeries[];
  format?: ValueFormat;
  width: number;
  /** The tool's chart area is 264 px; horizontal bars size to their rows. */
  height?: number;
  /** Seconds since the chart was drawn, for the appear animation. Omit for a settled chart. */
  age?: number;
  /** Legend order by series name, when it differs from the series order. */
  legend?: readonly string[];
  /** How many lines the legend wraps to. Recharts takes each extra line from the plot, as here. */
  legendLines?: number;
  /** Only the frame, grid and axes, as before there's data. */
  empty?: boolean;
  style?: CSSProperties;
};

const ease = cubicBezier(0.25, 0.1, 0.25, 1);
const BAR_APPEAR = 0.4;
const LINE_APPEAR = 1.5;
const LEGEND = 30;
/** One more legend line: 18 px of text and the 4 px between rows. */
const LEGEND_LINE = 22;
const X_AXIS = 30;
const TICK_GAP = 8;
const ROW = 28;
const ROW_BAR = 16;

/** Recharts' nice ticks from zero (recharts-scale getNiceTickValues, five ticks). */
export function niceTicks(max: number, count = 5): number[] {
  if (!(max > 0)) return Array.from({ length: count }, (_, i) => i);
  const rough = max / (count - 1);
  const digits = Math.floor(Math.log10(rough)) + 1;
  const unit = 10 ** digits;
  const scale = digits !== 1 ? 0.05 : 0.1;
  let steps = Math.ceil(rough / unit / scale - 1e-9);
  let step = steps * scale * unit;
  while (Math.ceil(max / step - 1e-9) + 1 > count) step = ++steps * scale * unit;
  return Array.from({ length: count }, (_, i) => Number((i * step).toPrecision(12)));
}

export function formatValue(value: number, format: ValueFormat = 'number') {
  if (format === 'percentage') return `${value}%`;
  if (format === 'currency') {
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toLocaleString('en-US')}`;
  }
  return value.toLocaleString('en-US');
}

type Point = { x: number; y: number };

/** d3's curveMonotoneX, which Recharts' type="monotone" uses. */
function monotone(points: readonly Point[]): string {
  const [first] = points;
  if (!first) return '';
  if (points.length < 3) return points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join('');
  const sign = (n: number) => (n < 0 ? -1 : 1);
  const slope3 = (a: Point, b: Point, c: Point) => {
    const h0 = b.x - a.x;
    const h1 = c.x - b.x;
    const s0 = (b.y - a.y) / (h0 || (h1 < 0 ? -0 : 0));
    const s1 = (c.y - b.y) / (h1 || (h0 < 0 ? -0 : 0));
    const p = (s0 * h1 + s1 * h0) / (h0 + h1);
    return (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  };
  const slope2 = (a: Point, b: Point, t: number) => {
    const h = b.x - a.x;
    return h ? ((3 * (b.y - a.y)) / h - t) / 2 : t;
  };
  const tangents: number[] = [];
  for (let i = 1; i < points.length - 1; i++) tangents[i] = slope3(points[i - 1]!, points[i]!, points[i + 1]!);
  tangents[0] = slope2(points[0]!, points[1]!, tangents[1]!);
  const n = points.length - 1;
  tangents[n] = slope2(points[n - 1]!, points[n]!, tangents[n - 1]!);
  let d = `M${first.x},${first.y}`;
  for (let i = 0; i < n; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const dx = (b.x - a.x) / 3;
    d += `C${a.x + dx},${a.y + dx * tangents[i]!},${b.x - dx},${b.y - dx * tangents[i + 1]!},${b.x},${b.y}`;
  }
  return d;
}

/** A monotone path's length, by sampling its curves, for the draw-in. */
function lengthOf(points: readonly Point[]): number {
  if (points.length < 2) return 0;
  // Close enough: the curve stays within a pixel or two of its chords and their bends.
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return length * 1.01;
}

/** One series' look in the legend: a dot for bars, a line (dashed, dotted or with its dot) for lines. */
function LegendIcon({ series, asLine }: { series: ChartSeries; asLine: boolean }) {
  if (!asLine) return <span className="cb-legend-dot" style={{ background: series.color }} />;
  const style = series.style ?? 'solid-filled';
  return (
    <span className="cb-legend-line">
      <span className={`cb-legend-stroke is-${style}`} style={{ '--cb-stroke': series.color } as CSSProperties} />
      {style === 'solid-filled' && <span className="cb-legend-mark" style={{ background: series.color }} />}
    </span>
  );
}

/**
 * A chart card's chart, as Recharts lays it out in the tool. Vertical charts
 * keep a 60 px value axis on the left; horizontal bars keep 90 px of margin and
 * an 85 px category axis for clinician names.
 */
export function Chart({ kind, categories, series, format = 'number', width, height = 264, age = Infinity, legend, legendLines = 1, empty, style }: ChartProps) {
  const horizontal = kind === 'horizontal';
  const legendHeight = LEGEND + (legendLines - 1) * LEGEND_LINE;
  const plotHeight = horizontal ? categories.length * ROW : height - legendHeight - X_AXIS - 5;
  const svgHeight = horizontal ? 5 + plotHeight + X_AXIS : height - legendHeight;
  const left = horizontal ? 175 : 65;
  const right = width - (horizontal ? 20 : 5);
  const top = 5;
  const bottom = top + plotHeight;
  const plotWidth = right - left;

  const stacked = kind === 'stacked';
  const isLine = (s: ChartSeries) => kind === 'line' || Boolean(s.line);
  const bars = series.filter(s => !isLine(s));
  const lines = series.filter(isLine);
  const totals = categories.map((_, i) =>
    stacked ? bars.reduce((sum, s) => sum + (s.values[i] ?? 0), 0) : Math.max(0, ...bars.map(s => s.values[i] ?? 0)),
  );
  const max = Math.max(0, ...totals, ...lines.flatMap(s => s.values));
  const ticks = niceTicks(max);
  const top_ = ticks.at(-1) ?? 1;

  const barGrow = ease(clamp01(age / BAR_APPEAR));
  const lineDraw = ease(clamp01(age / LINE_APPEAR));
  const dotsIn = age >= LINE_APPEAR;

  // Value to pixel, along the value axis.
  const valueY = (v: number) => bottom - (v / top_) * plotHeight;
  const valueX = (v: number) => left + (v / top_) * plotWidth;

  // Categories: bands for bars, evenly spaced points (20 px in from each end) for line charts.
  const band = (horizontal ? plotHeight : plotWidth) / categories.length;
  const center = (i: number) => (kind === 'line' ? left + 20 + (i * (plotWidth - 40)) / Math.max(1, categories.length - 1) : left + band * (i + 0.5));
  const barWidth = Math.min(32, band * 0.8);

  const order = (legend ?? series.map(s => s.name)).map(name => series.find(s => s.name === name)).filter((s): s is ChartSeries => Boolean(s));

  return (
    <div className="cb-chart" style={{ width, height: svgHeight + legendHeight, ...style }}>
      <svg width={width} height={svgHeight} viewBox={`0 0 ${width} ${svgHeight}`} aria-hidden="true">
        {/* The grid: dashed lines at each value tick, across for vertical charts and up for horizontal ones. */}
        <g className="cb-grid">
          {ticks.map(v =>
            horizontal ? (
              <line key={v} x1={valueX(v)} x2={valueX(v)} y1={top} y2={bottom} />
            ) : (
              <line key={v} x1={left} x2={right} y1={valueY(v)} y2={valueY(v)} />
            ),
          )}
        </g>
        {/* Value ticks. */}
        <g className="cb-ticks">
          {ticks.map(v =>
            horizontal ? (
              <text key={v} x={valueX(v)} y={bottom + TICK_GAP} dy="0.71em" textAnchor="middle">{formatValue(v, format)}</text>
            ) : (
              <text key={v} x={left - TICK_GAP} y={valueY(v)} dy="0.355em" textAnchor="end">{formatValue(v, format)}</text>
            ),
          )}
        </g>
        {/* The category axis, its line and labels. */}
        {horizontal ? <line className="cb-axis" x1={left} x2={left} y1={top} y2={bottom} /> : <line className="cb-axis" x1={left} x2={right} y1={bottom} y2={bottom} />}
        <g className="cb-ticks">
          {categories.map((label, i) =>
            horizontal ? (
              <text key={label} x={left - TICK_GAP} y={top + band * (i + 0.5)} dy="0.355em" textAnchor="end">{label}</text>
            ) : (
              <text key={label} x={center(i)} y={bottom + TICK_GAP} dy="0.71em" textAnchor="middle">{label}</text>
            ),
          )}
        </g>

        {!empty && (
          <>
            {/* Bars grow from their base, each segment of a stack from its own bottom. */}
            {bars.map((s, k) =>
              categories.map((_, i) => {
                const value = s.values[i] ?? 0;
                if (horizontal) {
                  const w = (valueX(value) - left) * barGrow;
                  return <rect key={`${s.name}-${i}`} x={left} y={top + band * i + (band - ROW_BAR) / 2} width={Math.max(0, w)} height={ROW_BAR} fill={s.color} />;
                }
                const base = stacked ? bars.slice(0, k).reduce((sum, b) => sum + (b.values[i] ?? 0), 0) : 0;
                const y0 = valueY(base);
                const h = (y0 - valueY(base + value)) * barGrow;
                return <rect key={`${s.name}-${i}`} x={center(i) - barWidth / 2} y={y0 - h} width={barWidth} height={Math.max(0, h)} fill={s.color} />;
              }),
            )}
            {/* Lines draw along their length; dashed and dotted ones reveal left to right. */}
            {lines.map(s => {
              const points = s.values.map((v, i) => ({ x: center(i), y: valueY(v) }));
              const d = monotone(points);
              const lineStyle = s.style ?? 'solid-filled';
              const dash = lineStyle === 'dashed' ? '5 5' : lineStyle === 'dotted' ? '2 2' : undefined;
              const length = lengthOf(points);
              const firstX = points[0]?.x ?? left;
              const lastX = points.at(-1)?.x ?? right;
              const id = `cb-clip-${s.name.replace(/\W+/g, '-')}`;
              return (
                <g key={s.name}>
                  {dash && lineDraw < 1 && (
                    <clipPath id={id}>
                      <rect x={firstX - 2} y={0} width={(lastX - firstX + 4) * lineDraw} height={svgHeight} />
                    </clipPath>
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2}
                    strokeDasharray={dash ?? (lineDraw < 1 ? `${length * lineDraw}px ${length}px` : undefined)}
                    clipPath={dash && lineDraw < 1 ? `url(#${id})` : undefined}
                  />
                  {lineStyle === 'solid-filled' && dotsIn && points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3} fill={s.color} stroke={s.color} strokeWidth={2} />)}
                </g>
              );
            })}
          </>
        )}
      </svg>
      <div className="cb-legend">
        {order.map(s => (
          <span key={s.name} className="cb-legend-item">
            <LegendIcon series={s} asLine={isLine(s)} />
            <span>{s.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

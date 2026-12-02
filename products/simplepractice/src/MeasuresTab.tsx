import { Fragment, useId, type CSSProperties, type ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { smoothPath, type ChartPoint } from './curve.ts';
import { Icon } from './icons.tsx';
import type { MeasureChart, Series, SeriesShape, SeverityBand } from './types.ts';

const never = () => false;

/** Geometry shared by every chart card, in page pixels (Patrick's Figma, 1440 wide). */
const CARD = { left: 252, width: 860, gap: 24, padTop: 32, labelGap: 12, labelHeight: 16, padBottom: 24 };
const RANGES = ['All', '1 year', '6 months', '3 months'] as const;

/**
 * Where a chart card's parts sit across its width, in card pixels. At the
 * product's 860 the ticks sit at 196, the plot runs from 220 to 664 with its
 * first and last check-ins 24px and 28px inside it, and the severity scale or
 * legend starts 50px past it. A narrower card, such as a demo setting charts
 * beside smaller cards, takes most of the difference from the plot and up to
 * 24px and 28px from the margins either side of it.
 */
export function chartGeometry(width: number = CARD.width) {
  const squeeze = Math.min(1, Math.max(0, (CARD.width - width) / 140));
  const plotLeft = 220 - 24 * squeeze;
  const plotRight = width - (196 - 28 * squeeze);
  const bandLeft = plotRight + 50 - 14 * squeeze;
  return { width, plotLeft, plotRight, firstX: plotLeft + 24, lastX: plotRight - 28, tickLeft: plotLeft - 24, bandLeft, legendLeft: bandLeft + 3 };
}

export type ChartTooltip = { chart: string; index: number; opacity: number };
/**
 * The legend's focus: how hovered each series' legend item is, 0..1, by series
 * id. A focused series greys out the others; two half-focused series crossfade.
 */
export type ChartFocus = Readonly<Record<string, number>>;

export type MeasuresTabProps = {
  charts: readonly MeasureChart[];
  /** Top of the first card. The range chips sit 56px above it. */
  top?: number;
  /** A check-in to show, for stills: its guide line and tooltip, at `opacity`. */
  tooltip?: ChartTooltip;
  /**
   * Where the pointer has been over the last moment, in page coordinates, oldest
   * first; null where it was off the page. A chart under it shows the nearest
   * check-in's tooltip, which glides between columns as the pointer moves and
   * fades as it leaves, the way the product's charts follow the mouse.
   */
  pointer?: readonly (ChartPoint | null)[];
  /** How far each chart's load animation has run, 0..1 and linear, by chart id. Unlisted charts are drawn. */
  reveal?: Readonly<Record<string, number>>;
  /**
   * The load animation, as analytics products draw line charts. `rise` (the
   * default) is amCharts' series.appear(): every check-in rises from the bottom
   * of the axis together, easing out, as the series fades in. `wipe` draws the
   * line left to right, like Highcharts and Recharts, with markers popping as it
   * reaches them.
   */
  drawIn?: 'rise' | 'wipe';
  /** The legend's focus, by chart id. */
  focus?: Readonly<Record<string, ChartFocus | undefined>>;
  hovered?: (target: string) => boolean;
};

/**
 * The client's Measures tab: a card per measure with its trend since baseline.
 * Single-score measures shade their axis by severity and badge the latest
 * score; multi-part measures draw a line per part with a legend.
 *
 * Cursor targets: point:<chart>:<index> (a column over each check-in, which
 * shows its tooltip) and legend:<chart>:<series>.
 */
export function MeasuresTab({ charts, top = 268, tooltip, pointer, reveal = {}, drawIn = 'rise', focus = {}, hovered = never }: MeasuresTabProps) {
  let y = top;
  return (
    <div className="sp-measures">
      <div className="sp-ranges" style={{ top: top - 56 }}>
        {RANGES.map((range, i) => <span key={range} className={cx('sp-range', i === 0 && 'is-active')}>{range}</span>)}
      </div>
      {charts.map(chart => {
        const height = CARD.padTop + chart.plotHeight + CARD.labelGap + CARD.labelHeight + CARD.padBottom;
        const card = (
          <ChartCard
            key={chart.id}
            chart={chart}
            top={y}
            height={height}
            tooltip={tooltip?.chart === chart.id ? tooltip : undefined}
            pointer={pointer}
            reveal={reveal[chart.id] ?? 1}
            drawIn={drawIn}
            focus={focus[chart.id]}
            hovered={hovered}
          />
        );
        y += height + CARD.gap;
        return card;
      })}
    </div>
  );
}

/**
 * How far each part of a chart card has come in, 0..1, for a card that builds
 * itself piece by piece instead of all at once. Every part defaults to 1.
 *  - title and stats fade; axis draws each gridline from the left, bottom up,
 *    as its tick fades in; months fade; bands grow up the scale band by band;
 *    legend items fade in in turn.
 *  - badge: the latest-score badge's opacity, which otherwise pops as the line
 *    reaches it. Multi-part charts can show it too while they turn from a single score.
 */
export type ChartParts = { title?: number; stats?: number; axis?: number; months?: number; bands?: number; legend?: number; badge?: number };

export type ChartCardProps = {
  chart: MeasureChart;
  top: number;
  height: number;
  /** The card's left edge; the Measures tab puts it at 252. */
  left?: number;
  /** Narrower than the product's 860, for a demo; see chartGeometry. */
  width?: number;
  /** No border or background, for a frame the caller draws. */
  bare?: boolean;
  tooltip?: ChartTooltip;
  pointer?: readonly (ChartPoint | null)[];
  reveal: number;
  drawIn: 'rise' | 'wipe';
  focus?: ChartFocus;
  /** Gridlines to draw instead of the chart's ticks, each with its opacity, while the scale changes. */
  ticks?: readonly { value: number; opacity: number }[];
  /** Each series' opacity, by id, while a part splits from the total. */
  seriesOpacity?: Readonly<Record<string, number>>;
  parts?: ChartParts;
  /** In place of the chart's own title and change lines, such as one measure's crossfading to the next. */
  title?: ReactNode;
  stats?: ReactNode;
  hovered?: (target: string) => boolean;
};

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const show = (amount?: number) => amount === undefined || amount > 0;
const fade = (amount?: number): CSSProperties | undefined => (amount !== undefined && amount < 1 ? { opacity: amount } : undefined);
/** Fades in as it rises the last 6px into place. */
const riseIn = (amount?: number): CSSProperties | undefined =>
  amount !== undefined && amount < 1 ? { opacity: amount, transform: `translateY(${6 * (1 - easeOutCubic(amount))}px)` } : undefined;

/**
 * One measure's card on the Measures tab: its title and change since baseline
 * and since last, its trend on a smooth line through each check-in, and either
 * the severity scale with the latest score badged (single scores) or a legend
 * (multi-part measures).
 */
export function ChartCard({ chart, top, height, left, width, bare, tooltip, pointer, reveal: progress, drawIn, focus = {}, ticks, seriesOpacity, parts = {}, title, stats, hovered = never }: ChartCardProps) {
  const clip = useId();
  const plotTop = CARD.padTop;
  const plotBottom = plotTop + chart.plotHeight;
  const count = chart.dates.length;
  const g = chartGeometry(width);
  // Only a narrower card places its parts inline; at 860 the stylesheet does.
  const narrow = g.width !== CARD.width;
  const xAt = (i: number) => g.firstX + (i * (g.lastX - g.firstX)) / Math.max(1, count - 1);
  const yAt = (value: number) => plotBottom - (value / chart.max) * chart.plotHeight;
  const step = (g.lastX - g.firstX) / Math.max(1, count - 1);
  const single = chart.series.length === 1;
  const topAt = (i: number) => Math.min(...chart.series.map(s => yAt(s.values[i] ?? 0)));
  const gridlines = ticks ?? chart.ticks.map(value => ({ value, opacity: 1 }));
  const axis = parts.axis ?? 1;

  // The legend's focus: each series greys by how much the others are focused.
  const focusTotal = Math.min(1, Object.values(focus).reduce((sum, amount) => sum + amount, 0));
  const muteOf = (id: string) => Math.max(0, focusTotal - (focus[id] ?? 0));
  const focused = Object.entries(focus).reduce<[string | undefined, number]>((best, [id, amount]) => (amount > best[1] ? [id, amount] : best), [undefined, 0])[0];
  // Total draws on top of its parts, and a focused series on top of everything.
  const order = [...chart.series].reverse().sort((a, b) => Number(a.id === focused) - Number(b.id === focused));

  // The load animation. Rise: the whole line grows up from the x-axis, keeping its
  // shape, as the series fades in. Wipe: the line draws left to right past the last check-in.
  const rising = drawIn === 'rise' && progress < 1;
  const reveal = drawIn === 'wipe' ? easeInOutCubic(progress) : 1;
  const rise = rising ? easeOutCubic(progress) : 1;
  const plotY = (value: number) => plotBottom + (yAt(value) - plotBottom) * rise;
  const wipeFrom = xAt(0) - 8;
  const wipeX = wipeFrom + (xAt(count - 1) + 16 - wipeFrom) * reveal;
  const popAt = (x: number) => (drawIn === 'wipe' ? clamp01((wipeX - x + 4) / 20) : rise);

  // The pointer's column in each recent sample, or null off the plot.
  const columnOf = (p: ChartPoint | null) => {
    if (!p) return null;
    const x = p.x - CARD.left;
    const y = p.y - top;
    if (y < plotTop || y > plotBottom || x < xAt(0) - step / 2 || x > xAt(count - 1) + step / 2) return null;
    return Math.min(count - 1, Math.max(0, Math.round((x - xAt(0)) / step)));
  };
  const columns = (pointer ?? []).map(columnOf).filter((i): i is number => i !== null);
  // How hovered each check-in's markers are: the share of the recent pointer
  // samples over its column, so the highlight fades between columns with the tooltip.
  const activeAt = (i: number) => (pointer?.length ? columns.filter(c => c === i).length / pointer.length : tooltip?.index === i ? tooltip.opacity : 0);
  const tip = columns.length
    ? {
        index: columns.at(-1) ?? 0,
        opacity: columns.length / (pointer?.length ?? 1),
        x: columns.reduce((sum, i) => sum + xAt(i), 0) / columns.length,
        y: columns.reduce((sum, i) => sum + topAt(i), 0) / columns.length,
      }
    : tooltip && { index: tooltip.index, opacity: tooltip.opacity, x: xAt(tooltip.index), y: topAt(tooltip.index) };

  return (
    <div className={cx('sp-chart-card', bare && 'is-bare')} style={{ top, height, left, width: narrow ? g.width : undefined }}>
      {show(parts.title) && <div className="sp-chart-title" style={fade(parts.title)}>{title ?? chart.title}</div>}
      {show(parts.stats) && <div className="sp-chart-stats" style={riseIn(parts.stats)}>{stats ?? <ChartStats chart={chart} />}</div>}

      {gridlines.map(({ value, opacity }, i) => {
        // Bottom up: each gridline draws from the left as its tick fades in.
        const drawn = axis >= 1 ? 1 : easeOutCubic(clamp01((axis - i * 0.08) / 0.5));
        if (drawn <= 0 || opacity <= 0) return null;
        return (
          <Fragment key={value}>
            <span className="sp-chart-tick" style={{ top: yAt(value) - 8, left: narrow ? g.tickLeft : undefined, opacity: opacity * drawn < 1 ? opacity * drawn : undefined }}>{value}</span>
            <span className="sp-chart-grid" style={{ top: yAt(value), ...(narrow ? { left: g.plotLeft, width: g.plotRight - g.plotLeft } : undefined), opacity: opacity < 1 ? opacity : undefined, transform: drawn < 1 ? `scaleX(${drawn})` : undefined }} />
          </Fragment>
        );
      })}
      {show(parts.months) && chart.months.map(month => (
        <span key={month.label} className="sp-chart-month" style={{ left: xAt(0) + month.at * (xAt(count - 1) - xAt(0)), top: plotBottom + CARD.labelGap, ...fade(parts.months) }}>{month.label}</span>
      ))}

      {tip && <span className="sp-chart-guide" style={{ left: tip.x, top: plotTop, height: chart.plotHeight, opacity: tip.opacity }} />}

      <svg className="sp-chart-lines" width={g.width} height={height} aria-hidden="true">
        {drawIn === 'wipe' && reveal < 1 && (
          <defs>
            <clipPath id={clip}><rect x={0} y={0} width={Math.max(0, wipeX)} height={height} /></clipPath>
          </defs>
        )}
        {order.map(series => {
          const points: ChartPoint[] = series.values.map((v, i) => ({ x: xAt(i), y: plotY(v) }));
          return (
            <g key={series.id} className={cx('sp-series', `is-${series.id}`, single && 'is-single')} style={{ '--mute': muteOf(series.id) } as CSSProperties} opacity={seriesOpacity?.[series.id]}>
              <path className="sp-line" d={smoothPath(points)} clipPath={drawIn === 'wipe' && reveal < 1 ? `url(#${clip})` : undefined} opacity={rising ? rise : undefined} />
              {points.map((p, i) => (single && i === count - 1 ? null : <Marker key={i} shape={series.shape} at={p} pop={popAt(p.x)} active={activeAt(i)} />))}
            </g>
          );
        })}
      </svg>

      {chart.bands && (parts.badge !== undefined || single) && (
        <LatestBadge
          chart={chart}
          x={xAt(count - 1)}
          y={plotY(chart.series[0]?.values.at(-1) ?? 0)}
          pop={parts.badge ?? popAt(xAt(count - 1))}
        />
      )}
      {chart.bands && show(parts.bands) && <BandScale bands={chart.bands} yAt={yAt} grow={parts.bands ?? 1} left={narrow ? g.bandLeft : undefined} />}
      {!single && show(parts.legend) && (
        <div className="sp-legend" style={{ top: plotTop - 8, left: narrow ? g.legendLeft : undefined }}>
          {chart.series.map((series, i) => (
            <span key={series.id} className={cx('sp-legend-item', hovered(`legend:${chart.id}:${series.id}`) && 'is-hover')} style={riseIn(parts.legend === undefined ? undefined : clamp01((parts.legend - i * 0.15) / 0.7))} {...target(`legend:${chart.id}:${series.id}`, 'pointingHand')}>
              <svg width="12" height="12" aria-hidden="true" className={cx('sp-series', `is-${series.id}`)}><Marker shape={series.shape} at={{ x: 6, y: 6 }} /></svg>
              {series.label}
            </span>
          ))}
        </div>
      )}

      {chart.dates.map((_, i) => (
        <span key={i} className="sp-chart-column" style={{ left: xAt(i) - step / 2, top: plotTop, width: step, height: chart.plotHeight }} {...target(`point:${chart.id}:${i}`)} />
      ))}

      {tip && <Tooltip chart={chart} index={tip.index} style={{ left: tip.x, top: tip.y - 6, opacity: tip.opacity }} />}
    </div>
  );
}

/** A chart's change lines, under the sub-heading multi-part measures give them. */
export function ChartStats({ chart }: { chart: Pick<MeasureChart, 'statsFor' | 'sinceBaseline' | 'sinceLast'> }) {
  return (
    <>
      {chart.statsFor && <div className="sp-chart-stats-for">{chart.statsFor}</div>}
      <ChangeLine value={chart.sinceBaseline} label="since baseline" />
      <ChangeLine value={chart.sinceLast} label="since last" />
    </>
  );
}

function ChangeLine({ value, label }: { value: number; label: string }) {
  const better = value <= 0;
  return (
    <div className="sp-change">
      <Icon name={value <= 0 ? 'arrowDown' : 'arrowUp'} size={10} className={better ? 'sp-better' : 'sp-worse'} />
      <b className={better ? 'sp-better' : 'sp-worse'}>{Math.abs(value)}</b> {label}
    </div>
  );
}

/**
 * Chart markers from Patrick's Figma (Circle-on, Diamond-on, Triangle-on): a
 * light fill inside a 2px ring, in a 12px box centred on the point.
 */
const MARKERS: Record<SeriesShape, { fill: string; ring: string }> = {
  circle: {
    fill: 'M10 6A4 4 0 1 1 2 6A4 4 0 1 1 10 6Z',
    ring: 'M6 8A2 2 0 1 0 6 4A2 2 0 1 0 6 8ZM6 10A4 4 0 1 0 6 2A4 4 0 1 0 6 10Z',
  },
  diamond: {
    fill: 'M1.71 6.66C1.32 6.27 1.32 5.63 1.71 5.24L5.24 1.71C5.63 1.32 6.27 1.32 6.66 1.71L10.19 5.24C10.58 5.63 10.58 6.27 10.19 6.66L6.66 10.19C6.27 10.58 5.63 10.58 5.24 10.19Z',
    ring: 'M3.83 5.95L5.95 8.07L8.07 5.95L5.95 3.83ZM1.71 5.24C1.32 5.63 1.32 6.27 1.71 6.66L5.24 10.19C5.63 10.58 6.27 10.58 6.66 10.19L10.19 6.66C10.58 6.27 10.58 5.63 10.19 5.24L6.66 1.71C6.27 1.32 5.63 1.32 5.24 1.71Z',
  },
  triangle: {
    fill: 'M5.13 2.5C5.52 1.83 6.48 1.83 6.87 2.5L10.33 8.5C10.71 9.17 10.23 10 9.46 10H2.54C1.77 10 1.28 9.17 1.67 8.5Z',
    ring: 'M6 5L4.27 8H7.73ZM6.87 2.5C6.48 1.83 5.52 1.83 5.13 2.5L1.67 8.5C1.28 9.17 1.77 10 2.54 10H9.46C10.23 10 10.71 9.17 10.33 8.5Z',
  },
};

/**
 * `pop` grows the marker in from 40% as the draw-in reaches it. `active` (0..1) is
 * its hover: it fills with its line's color and grows a fifth, as chart points do
 * under the pointer.
 */
function Marker({ shape, at, pop = 1, active = 0 }: { shape: SeriesShape; at: ChartPoint; pop?: number; active?: number }) {
  const { fill, ring } = MARKERS[shape];
  if (pop <= 0) return null;
  const scale = (0.4 + 0.6 * pop) * (1 + 0.2 * active);
  return (
    <g
      className="sp-marker"
      opacity={pop < 1 ? pop : undefined}
      style={active > 0 ? ({ '--active': active } as CSSProperties) : undefined}
      transform={`translate(${at.x - 6 * scale} ${at.y - 6 * scale})${scale !== 1 ? ` scale(${scale})` : ''}`}
    >
      <path className="sp-marker-fill" d={fill} />
      <path className="sp-marker-ring" d={ring} fillRule="evenodd" />
    </g>
  );
}

function LatestBadge({ chart, x, y, pop }: { chart: MeasureChart; x: number; y: number; pop: number }) {
  const value = Math.round(chart.series[0]?.values.at(-1) ?? 0);
  const band = chart.bands?.find(b => value >= b.min && value <= b.max);
  if (pop <= 0) return null;
  const grow = pop < 1 ? { opacity: pop, transform: `scale(${0.6 + 0.4 * pop})` } : undefined;
  return <span className={cx('sp-latest', band && `is-${band.tone}`)} style={{ left: x - 12, top: y - 12, ...grow }}>{value}</span>;
}

/** `grow` 0..1 grows the scale up from its lowest band, each band in turn, its label fading in as it fills. */
function BandScale({ bands, yAt, grow = 1, left }: { bands: readonly SeverityBand[]; yAt: (v: number) => number; grow?: number; left?: number }) {
  return (
    <>
      {bands.map((band, i) => {
        const p = grow >= 1 ? 1 : easeOutCubic(clamp01((grow - i * 0.15) / 0.55));
        if (p <= 0) return null;
        // Bands meet halfway between whole scores, such as 4.5 between None-minimal and Mild.
        const from = i === 0 ? band.min : band.min - 0.5;
        const to = i === bands.length - 1 ? band.max : band.max + 0.5;
        const top = yAt(to);
        const bottom = yAt(from);
        return (
          <Fragment key={band.label}>
            <span className={cx('sp-band', `is-${band.tone}`)} style={{ top, height: bottom - top, left, transform: p < 1 ? `scaleY(${p})` : undefined }} />
            <span className="sp-band-label" style={{ top: (top + bottom) / 2 - 8, left: left === undefined ? undefined : left + 14, opacity: p < 1 ? p : undefined }}>{band.label}</span>
          </Fragment>
        );
      })}
    </>
  );
}

function Tooltip({ chart, index, style }: { chart: MeasureChart; index: number; style: CSSProperties }) {
  const single = chart.series.length === 1;
  const series = chart.series[0];
  const value = series?.values[index] ?? 0;
  const band = chart.bands?.find(b => value >= b.min && value <= b.max);
  return (
    <div className={cx('sp-tooltip', single ? 'is-single' : 'is-multi')} style={style}>
      <div className="sp-tooltip-date">{chart.dates[index]}<Icon name="chevronRight" size={8} /></div>
      {single && series ? (
        <>
          <div className="sp-tooltip-score"><b>{value}</b><span>/{series.max}</span></div>
          {band && <div className="sp-tooltip-band">{band.label}</div>}
        </>
      ) : (
        chart.series.map((s: Series) => (
          <div key={s.id} className="sp-tooltip-row">
            <svg width="12" height="12" aria-hidden="true" className={cx('sp-series', `is-${s.id}`)}><Marker shape={s.shape} at={{ x: 6, y: 6 }} /></svg>
            <span>{s.label}</span>
            <b>{s.values[index]}</b><span className="sp-tooltip-max">/{s.max}</span>
          </div>
        ))
      )}
      <svg className="sp-tooltip-arrow" width="29" height="10" viewBox="0 0 29 10" aria-hidden="true">
        <path d="M18.24 7.35C16.47 9.19 13.53 9.19 11.76 7.35L5.98 1.35L5.17 0.5H24.84L24.02 1.35Z" />
        <rect width="29" height="1" />
      </svg>
    </div>
  );
}

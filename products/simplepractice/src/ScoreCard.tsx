import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import type { Criterion, ScoreSummary, Subscale, Tone } from './types.ts';

/**
 * Where each part of a score card sits, from Patrick's Figma (Score mockups).
 * Figma drew the cards a few pixels apart from each other (two radii, a gauge
 * 4px higher on PCL-5); the cards share one rhythm here, so any measure's card
 * can become another's without its title or gauge jumping.
 */
export const SCORE_CARD = {
  width: 364,
  /** Wide enough for a criteria table. */
  wideWidth: 558,
  radius: 8,
  pad: 24,
  /** The title's top. */
  titleY: 24,
  /** A risk level's label, and its dots 56px under it. */
  riskY: 56,
  dotsY: 112,
  gaugeY: 64,
  /** Subscales or criteria under a gauge. */
  moduleY: 184,
  /** Subscales with no gauge above them. */
  subscalesY: 72,
  padBottom: 32,
  /** Under a table: its last row's own 8px padding makes up the rest of 32. */
  tablePadBottom: 24,
  /** A subscale: its label line, a 4px gap and the 12px bar, then 16px to the next. */
  subscale: 36,
  subscaleGap: 16,
  tableHead: 32,
  tableRow: 36,
} as const;

/** The size of a measure's card, from the parts it holds. */
export function scoreCardSize(summary: ScoreSummary): { width: number; height: number } {
  const { width, wideWidth, riskY, gaugeY, moduleY, subscalesY, padBottom, tablePadBottom, subscale, subscaleGap, tableHead, tableRow } = SCORE_CARD;
  if (summary.risk) return { width, height: riskY + 72 + padBottom };
  const below = summary.gauge ? moduleY : subscalesY;
  if (summary.criteria) return { width: wideWidth, height: below + tableHead + tableRow * summary.criteria.rows.length + tablePadBottom };
  if (summary.subscales) {
    const n = summary.subscales.length;
    return { width, height: below + n * subscale + (n - 1) * subscaleGap + padBottom };
  }
  return { width, height: gaugeY + GAUGE.height + padBottom };
}

/** A part entering or leaving: its opacity and how far below its place it sits. */
export type Presence = { opacity?: number; y?: number };

const presenceStyle = (presence?: Presence): CSSProperties | undefined => {
  if (!presence) return undefined;
  const { opacity = 1, y = 0 } = presence;
  return { opacity: opacity < 1 ? Math.max(0, opacity) : undefined, transform: y ? `translateY(${y}px)` : undefined };
};

/** A tone's color, as the tone classes in measures.css set --tone: sky is a step lighter. */
export const toneColor = (tone: Tone) => `var(--sp-${tone}-${tone === 'sky' ? 400 : 500})`;

/**
 * A color partway from one tone to another, for a gauge or bar changing tone.
 * Mixed in OKLCH, so green to yellow passes through chartreuse, not olive.
 */
export function mixTone(from: Tone, to: Tone, p: number): string {
  if (from === to || p >= 1) return toneColor(to);
  if (p <= 0) return toneColor(from);
  return `color-mix(in oklch, ${toneColor(to)} ${(p * 100).toFixed(1)}%, ${toneColor(from)})`;
}

/**
 * The score gauge's geometry, in its 174 × 96 box: a 147° arc of radius 84
 * with a 12px stroke, from Patrick's Figma. The results page and every score
 * card draw the same gauge.
 */
export const GAUGE = { width: 174, height: 96, cx: 87, cy: 90, radius: 84, from: 163.4, sweep: 146.8, stroke: 12 } as const;

/** A circular arc from one angle to another, clockwise on screen, angles in degrees counterclockwise from 3 o'clock. */
export function arcPath(cx: number, cy: number, radius: number, from: number, to: number): string {
  const point = (degrees: number) => {
    const a = (degrees * Math.PI) / 180;
    return `${(cx + radius * Math.cos(a)).toFixed(2)},${(cy - radius * Math.sin(a)).toFixed(2)}`;
  };
  const span = from - to;
  if (span >= 359.99) {
    // A full ring: two half circles, since one arc can't start and end on the same point.
    return `M${point(from)}A${radius},${radius} 0 1 1 ${point(from - 180)}A${radius},${radius} 0 1 1 ${point(from - 360)}`;
  }
  return `M${point(from)}A${radius},${radius} 0 ${span > 180 ? 1 : 0} 1 ${point(to)}`;
}

export type ScoreGaugeProps = {
  /** The number in the middle; fractional while it counts, shown rounded. */
  value: number;
  /** How much of the track the score fills, 0..1. */
  share: number;
  /** The arc's color: a tone, or any CSS color while it changes tone. */
  tone: Tone | { color: string };
  max: ReactNode;
  /** Under the number: the severity, a zone, or Total. */
  label: ReactNode;
  /** How much of the track is drawn, from its left end, 0..1, as it draws in. */
  track?: number;
  /** Opacity of the label. */
  labelOpacity?: number;
  /** Opacity of the scale's two ends. */
  endsOpacity?: number;
  /** Opacity of the number, such as while something else carries it away. */
  valueOpacity?: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * The score gauge: the score's share of the range drawn in its tone over a
 * grey track, with a 4px gap in the card's color where the score ends, the
 * score in the middle and the range's ends beside it.
 */
export function ScoreGauge({ value, share, tone, max, label, track = 1, labelOpacity = 1, endsOpacity = 1, valueOpacity = 1, className, style }: ScoreGaugeProps) {
  const { cx: x, cy: y, radius, from, sweep } = GAUGE;
  const filled = Math.min(1, Math.max(0, share));
  const toneStyle = typeof tone === 'string' ? undefined : ({ '--tone': tone.color } as CSSProperties);
  const value_ = filled > 0 ? arcPath(x, y, radius, from, from - sweep * filled) : '';
  const fade = (opacity: number) => (opacity < 1 ? { opacity: Math.max(0, opacity) } : undefined);
  return (
    <div className={cx('sp-gauge', typeof tone === 'string' && `is-${tone}`, className)} style={{ ...toneStyle, ...style }}>
      <svg width={GAUGE.width} height={GAUGE.height} viewBox={`0 0 ${GAUGE.width} ${GAUGE.height}`} aria-hidden="true">
        {track > 0 && <path className="sp-gauge-track" d={arcPath(x, y, radius, from, from - sweep * Math.min(1, track))} />}
        {filled > 0 && <path className="sp-gauge-cut" d={value_} />}
        {filled > 0 && <path className="sp-gauge-value" d={value_} />}
      </svg>
      {valueOpacity > 0 && <span className="sp-gauge-score" style={fade(valueOpacity)}>{Math.round(value)}</span>}
      <span className="sp-gauge-min" style={fade(endsOpacity)}>0</span>
      <span className="sp-gauge-severity" style={fade(labelOpacity)}>{label}</span>
      <span className="sp-gauge-max" style={fade(endsOpacity)}>{max}</span>
    </div>
  );
}

export type RiskLevelProps = {
  label: ReactNode;
  level: number;
  tones: readonly Tone[];
  /** Each level's name, lowest first, for the tooltip a hovered dot shows. */
  levels?: readonly string[];
  /** The label's entrance or exit. */
  head?: Presence;
  /** Each dot's scale, 0..1, as the dots pop in or out. */
  dots?: readonly number[];
  /** How far the current level's dot has filled, 0..1. */
  fill?: number;
  /**
   * How hovered each dot is, 0..1. A hovered dot grows a fifth, as chart points
   * do, and the tooltip under the row glides to the most hovered one.
   */
  hover?: readonly number[];
  style?: CSSProperties;
};

/** Risk dots are 16px, 12px apart. */
const RISK_DOT = { size: 16, pitch: 28 } as const;

/**
 * A categorical result, such as the C-SSRS screener's: the level in large type
 * over a dot per level, lowest first, the current one filled in its tone.
 *
 * Targets: risk:<i> for each dot, lowest first. Each is a 28px cell around its
 * dot, so the pointer passes from one dot's cell straight into the next and the
 * tooltip glides between them instead of closing.
 */
export function RiskLevel({ label, level, tones, levels, head, dots, fill = 1, hover, style }: RiskLevelProps) {
  const pad = (RISK_DOT.pitch - RISK_DOT.size) / 2;
  const centerOf = (i: number) => i * RISK_DOT.pitch + RISK_DOT.size / 2;
  // The tooltip sits where the hover is, weighted, so it glides as one dot's
  // hover fades and the next one's rises, and shows the level hovered most.
  const amounts = tones.map((_, i) => Math.max(0, hover?.[i] ?? 0));
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const shown = amounts.indexOf(Math.max(...amounts));
  const tip = levels?.[shown] && total > 0 ? { level: levels[shown], x: amounts.reduce((sum, amount, i) => sum + amount * centerOf(i), 0) / total, opacity: Math.min(1, total) } : undefined;
  return (
    <div className="sp-risk" style={style}>
      <div className="sp-risk-label" style={presenceStyle(head)}>{label}</div>
      <div className="sp-risk-dots">
        {tones.map((tone, i) => {
          const scale = dots?.[i] ?? 1;
          if (scale <= 0) return <i key={tone} />;
          const current = i === level;
          const size = (scale < 1 ? 0.4 + 0.6 * scale : 1) * (1 + 0.2 * (amounts[i] ?? 0));
          return (
            <i
              key={tone}
              className={`is-${tone}`}
              style={{
                opacity: scale < 1 ? scale : undefined,
                transform: size !== 1 ? `scale(${size})` : undefined,
                ...(current ? ({ '--fill': fill } as CSSProperties) : undefined),
              }}
              data-current={current || undefined}
            />
          );
        })}
        {tones.map((tone, i) => <span key={`hit-${tone}`} className="sp-risk-hit" style={{ left: i * RISK_DOT.pitch - pad, top: -pad }} {...target(`risk:${i}`)} />)}
        {tip && (
          <div className="sp-tooltip is-risk" style={{ left: tip.x, opacity: tip.opacity < 1 ? tip.opacity : undefined }}>
            {tip.level}
            <svg className="sp-tooltip-arrow" width="29" height="10" viewBox="0 0 29 10" aria-hidden="true">
              <path d="M18.24 7.35C16.47 9.19 13.53 9.19 11.76 7.35L5.98 1.35L5.17 0.5H24.84L24.02 1.35Z" />
              <rect width="29" height="1" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A subscale row as drawn: its data, how far its bar has filled (0..1), and its
 * entrance or exit. While a score changes it's fractional, shown rounded, and
 * `color` is the bar's color partway to its new tone (see mixTone).
 */
export type SubscaleRow = Subscale & { fill?: number; presence?: Presence; color?: string };

/**
 * Subscale bars, 316 wide: each row's label and score over a bar filled to the
 * score's share in its tone. The fill's end is cut from the track by a 2px ring
 * in the card's color, as in Figma.
 */
export function Subscales({ rows, style }: { rows: readonly SubscaleRow[]; style?: CSSProperties }) {
  return (
    <div className="sp-subscales" style={style}>
      {rows.map(row => {
        const share = (row.score / row.max) * (row.fill ?? 1);
        return (
          <div key={row.label} className="sp-subscale" style={presenceStyle(row.presence)}>
            <div className="sp-subscale-line">
              <span>{row.label}</span>
              <b>{Math.round(row.score)}/{row.max}{row.note && <span> {row.note}</span>}</b>
            </div>
            <div className="sp-subscale-bar">
              {share > 0 && <i className={`is-${row.tone}`} style={{ width: Math.max(8, share * 316), ...(row.color ? ({ '--tone': row.color } as CSSProperties) : undefined) }} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A criteria row as drawn: its data, its entrance or exit, and how far its rule has drawn (0..1). */
export type CriterionRow = Criterion & { presence?: Presence; rule?: number };

/**
 * A criteria table, 510 wide: a row per cluster with its score and whether it
 * meets its criterion, under a header with a heavier rule.
 */
export function CriteriaTable({ heading, rows, head, style }: { heading: readonly [string, string, string]; rows: readonly CriterionRow[]; head?: Presence & { rule?: number }; style?: CSSProperties }) {
  return (
    <div className="sp-criteria" style={style}>
      <div className="sp-criteria-row is-head" style={presenceStyle(head)}>
        {heading.map(cell => <span key={cell}>{cell}</span>)}
        <i style={head?.rule !== undefined && head.rule < 1 ? { transform: `scaleX(${Math.max(0, head.rule)})` } : undefined} />
      </div>
      {rows.map((row, i) => (
        <div key={row.label} className="sp-criteria-row" style={presenceStyle(row.presence)}>
          <span>{row.label}</span>
          <span><b>{row.score}</b>/{row.max}</span>
          <span>{row.met ? 'Met' : 'Not met'}</span>
          {i < rows.length - 1 && <i style={row.rule !== undefined && row.rule < 1 ? { transform: `scaleX(${Math.max(0, row.rule)})` } : undefined} />}
        </div>
      ))}
    </div>
  );
}

export type ScoreCardProps = {
  summary: ScoreSummary;
  /**
   * The card's load animation, 0..1, as the product draws a result: the gauge
   * sweeps to the score as the number counts, bars fill, dots pop and table
   * rows settle in. 1 is at rest.
   */
  appear?: number;
  /**
   * Parts as a scene stages them while one result changes into another, in
   * place of the summary's: the gauge partway between two scores and tones,
   * and each bar partway to its new score.
   */
  staged?: { gauge?: Omit<ScoreGaugeProps, 'className' | 'style'>; subscales?: readonly SubscaleRow[] };
  style?: CSSProperties;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (p: number) => 1 - Math.pow(1 - clamp01(p), 3);
/** Progress through a window of a 0..1 animation. */
const during = (p: number, start: number, length: number) => clamp01((p - start) / length);

/**
 * A measure's score card, the frame every measure's results start from: Score
 * at the top, then whatever the measure's scoring needs.
 */
export function ScoreCard({ summary, appear = 1, staged, style }: ScoreCardProps) {
  const { width, height } = scoreCardSize(summary);
  return (
    <div className="sp-scorecard" style={{ width, height, ...style }}>
      <ScoreCardBody summary={summary} appear={appear} staged={staged} />
    </div>
  );
}

/**
 * A score card's contents at the card's own size, placed from its outer edge:
 * for a frame the caller draws, such as one that changes size around them.
 */
export function ScoreCardBody({ summary, appear = 1, staged, style }: ScoreCardProps) {
  const { width, height } = scoreCardSize(summary);
  const { risk, gauge, subscales, criteria } = summary;
  const center = (w: number) => (width - w) / 2;
  const sweep = easeOut(during(appear, 0.1, 0.7));
  const below = gauge ? SCORE_CARD.moduleY : SCORE_CARD.subscalesY;
  return (
    <div className="sp-scorecard-body" style={{ width, height, ...style }}>
      <div className="sp-scorecard-title">Score</div>
      {risk && (
        <RiskLevel
          {...risk}
          head={{ opacity: easeOut(during(appear, 0, 0.5)), y: 6 * (1 - easeOut(during(appear, 0, 0.5))) }}
          dots={risk.tones.map((_, i) => easeOut(during(appear, 0.2 + i * 0.12, 0.35)))}
          fill={easeOut(during(appear, 0.55, 0.35))}
          style={{ left: SCORE_CARD.pad, top: SCORE_CARD.riskY, width: width - SCORE_CARD.pad * 2 }}
        />
      )}
      {gauge && (
        <ScoreGauge
          {...(staged?.gauge ?? {
            value: gauge.score * sweep,
            share: (gauge.score / gauge.max) * sweep,
            tone: gauge.tone,
            max: gauge.max,
            label: gauge.label,
            labelOpacity: appear < 1 ? clamp01((sweep - 0.75) / 0.25) : 1,
          })}
          style={{ left: center(GAUGE.width), top: SCORE_CARD.gaugeY }}
        />
      )}
      {subscales && (
        <Subscales
          rows={staged?.subscales ?? subscales.map((row, i) => ({ ...row, fill: easeOut(during(appear, 0.2 + i * 0.08, 0.6)) }))}
          style={{ left: SCORE_CARD.pad, top: below, width: width - SCORE_CARD.pad * 2 }}
        />
      )}
      {criteria && (
        <CriteriaTable
          heading={criteria.heading}
          head={{ opacity: easeOut(during(appear, 0.15, 0.4)) }}
          rows={criteria.rows.map((row, i) => {
            const p = easeOut(during(appear, 0.25 + i * 0.08, 0.4));
            return { ...row, presence: { opacity: p, y: 6 * (1 - p) } };
          })}
          style={{ left: SCORE_CARD.pad, top: below, width: width - SCORE_CARD.pad * 2 }}
        />
      )}
    </div>
  );
}

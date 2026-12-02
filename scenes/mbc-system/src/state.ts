import { clamp01, cubicBezier, mix, mixPoint, spring, type Point, type Rect, type Script } from '@portfolio/demo-engine';
import {
  chartGeometry,
  GAUGE,
  mixTone,
  SCORE_CARD,
  toneColor,
  type ChartParts,
  type CriterionRow,
  type MeasureChart,
  type Presence,
  type RiskLevelProps,
  type ScoreGaugeProps,
  type ScoreSummary,
  type SubscaleRow,
} from '@portfolio/ui-simplepractice';
import { motionTokens } from '@portfolio/tokens';
import { CARDS, CENTER, centered, CHART_WIDTH, chartHeight, LIBRARY_IDS, MORPHS, sizeOf, slotOf, type CardId, type LibraryId } from './script.ts';

// The site's own curves: arrivals start fast and settle long, exits speed up as
// they go, and a change between two resting states eases in and settles long.
const enter = cubicBezier(...motionTokens.easing.enter.value);
const exit = cubicBezier(...motionTokens.easing.exit.value);
const standard = cubicBezier(...motionTokens.easing.standard.value);
/**
 * Anything that travels: a spring released from rest, quick off the mark and
 * long to settle, so it lands with weight. A symmetric ease-in-out here, the
 * first build's, read as mechanical (Patrick, October 6).
 */
const settle = spring(5.5);
/**
 * The gauge's flight into GAD-7's badge, the longest trip: it glides the whole
 * way instead of arriving early and waiting, and touches down at zero speed.
 * Fitted to a soft spring, spring(3.5), within 6% along the way; that spring
 * reached the badge at a third of its top speed and stopped in one frame.
 */
const glide = cubicBezier(0.32, 0, 0.49, 1);
/** The gauge's sweep and the bars' fill, as a charting library eases a load. */
const load = cubicBezier(0.33, 1, 0.68, 1);

/** Progress through a window of a 0..1 step. */
const win = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));
const mixRect = (a: Rect, b: Rect, p: number): Rect => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), width: mix(a.width, b.width, p), height: mix(a.height, b.height, p) });

/** A text that changes: what it was, what it becomes, and how far, 0..1. */
export type Change<T = string> = { from: T; to: T; p: number };
const still = <T,>(value: T): Change<T> => ({ from: value, to: value, p: 1 });

/** The gauge flying into the chart's latest-score badge: the arc closes into its ring as it shrinks. */
export type Flight = {
  center: Point;
  radius: number;
  stroke: number;
  /** The score's arc: where it starts and how far it runs, in degrees. */
  from: number;
  sweep: number;
  color: string;
  /** The grey track behind it, fading as the arc leaves. */
  track: number;
  /** The badge's inside, filling with the card's color as it lands. */
  fill: number;
  number: { value: number; at: Point; scale: number; bold: boolean; ink: number };
};

/** Everything the one card shows at a moment, in the card's own coordinates unless noted. */
export type Hub = {
  frame: Rect;
  radius: number;
  /** The title, and how far it has moved from centered (score cards) to the left (charts). */
  title: Change & { anchor: number };
  risk?: RiskLevelProps;
  gauge?: Omit<ScoreGaugeProps, 'max' | 'label'> & { max: Change; label: Change };
  subscales?: SubscaleRow[];
  criteria?: { heading: readonly [string, string, string]; head: Presence & { rule?: number }; rows: CriterionRow[] };
  chart?: { chart: MeasureChart; reveal: number; parts: ChartParts; ticks?: { value: number; opacity: number }[]; seriesOpacity?: Record<string, number>; stats: Change<MeasureChart> };
  /** In world coordinates. */
  flight?: Flight;
  /** C-SSRS's current-level dot on its way to becoming the PHQ-9 arc's first cap, in the card's coordinates. */
  seed?: { at: Point; size: number; color: string };
};

const summaryOf = (id: CardId): ScoreSummary => {
  const card = CARDS[id];
  if (card.kind !== 'score') throw new Error(`${id} is not a score card`);
  return card.summary;
};
const chartOf = (id: CardId): MeasureChart => {
  const card = CARDS[id];
  if (card.kind !== 'chart') throw new Error(`${id} is not a chart`);
  return card.chart;
};

const sized = (id: CardId) => centered(sizeOf(CARDS[id]));
const between = (a: CardId, b: CardId, p: number) => mixRect(sized(a), sized(b), p);

/**
 * C-SSRS → PHQ-9: the risk label and the other dots leave; the current level's
 * dot slides to where the gauge starts and becomes the cap the score's arc
 * grows from, as the track draws in behind it and the score sweeps to 13.
 */
function toPhq9(p: number): Hub {
  const b = summaryOf('phq9').gauge;
  const risk = summaryOf('cssrs').risk;
  if (!b || !risk) throw new Error('C-SSRS needs a risk level and PHQ-9 a gauge');
  const leave = exit(win(p, 0, 0.18));
  const sweep = load(win(p, 0.4, 0.96));
  // The dot leads; the card makes room a beat behind it.
  const frame = between('cssrs', 'phq9', standard(win(p, 0.12, 0.58)));
  // The dot, from its place in the row (16px dots 12px apart, centered) to the
  // gauge's left end, the center of the arc's round cap.
  const dotFrom = { x: frame.width / 2 + (risk.level - (risk.tones.length - 1) / 2) * 28, y: SCORE_CARD.dotsY + 8 };
  const cap = arcPoint(GAUGE.from);
  const dotTo = { x: (frame.width - GAUGE.width) / 2 + cap.x, y: SCORE_CARD.gaugeY + cap.y };
  const slide = settle(win(p, 0.06, 0.4));
  // The risk dots draw lemon a step lighter than the gauge does; see score.css.
  const levelColor = risk.tones[risk.level] === 'lemon' ? 'var(--sp-lemon-400)' : toneColor(risk.tones[risk.level] ?? b.tone);
  return {
    frame,
    radius: SCORE_CARD.radius,
    title: { ...still('Score'), anchor: 0 },
    risk: p < 0.3 ? {
      ...risk,
      head: { opacity: 1 - leave, y: -8 * leave },
      // The current level's dot leaves the row as the seed; the others pop out, right first.
      dots: risk.tones.map((_, i) => (i === risk.level && p > 0 ? 0 : 1 - exit(win(p, 0.03 + (2 - i) * 0.035, 0.19 + (2 - i) * 0.035)))),
    } : undefined,
    seed: p > 0 && sweep < 0.04 ? {
      at: { x: mix(dotFrom.x, dotTo.x, slide), y: mix(dotFrom.y, dotTo.y, slide) },
      size: mix(16, GAUGE.stroke, slide),
      color: `color-mix(in oklch, ${toneColor(b.tone)} ${(slide * 100).toFixed(1)}%, ${levelColor})`,
    } : undefined,
    gauge: p > 0.16 ? {
      value: b.score * sweep,
      share: (b.score / b.max) * sweep,
      tone: b.tone,
      track: enter(win(p, 0.16, 0.5)),
      valueOpacity: win(p, 0.3, 0.45),
      endsOpacity: win(p, 0.3, 0.5),
      labelOpacity: (sweep - 0.75) / 0.25,
      max: still(String(b.max)),
      label: still(b.label),
    } : undefined,
  };
}

/** A point on the gauge's arc, in its box. */
const arcPoint = (degrees: number): Point => {
  const a = (degrees * Math.PI) / 180;
  return { x: GAUGE.cx + GAUGE.radius * Math.cos(a), y: GAUGE.cy - GAUGE.radius * Math.sin(a) };
};

/** PHQ-9 → AUDIT: the gauge rescales to 15 of 40 and the three domains rise in under it. */
function toAudit(p: number): Hub {
  const a = summaryOf('phq9').gauge;
  const { gauge: b, subscales = [] } = summaryOf('audit');
  if (!a || !b) throw new Error('PHQ-9 and AUDIT need gauges');
  // The gauge leads; the card grows for the domains a beat behind it.
  const v = standard(win(p, 0, 0.45));
  return {
    frame: between('phq9', 'audit', standard(win(p, 0.06, 0.55))),
    radius: SCORE_CARD.radius,
    title: { ...still('Score'), anchor: 0 },
    gauge: {
      value: mix(a.score, b.score, v),
      share: mix(a.score / a.max, b.score / b.max, v),
      tone: b.tone,
      max: { from: String(a.max), to: String(b.max), p: win(p, 0.05, 0.4) },
      label: { from: a.label, to: b.label, p: win(p, 0.1, 0.45) },
    },
    subscales: subscales.map((row, i) => {
      const rise = enter(win(p, 0.16 + i * 0.08, 0.46 + i * 0.08));
      return { ...row, presence: { opacity: rise, y: 10 * (1 - rise) }, fill: load(win(p, 0.28 + i * 0.08, 0.78 + i * 0.08)) };
    }),
  };
}

/** AUDIT → PCL-5: the domains leave, the card widens, the gauge turns to 20 of 80 and the criteria table settles in. */
function toPcl5(p: number): Hub {
  const { gauge: a, subscales = [] } = summaryOf('audit');
  const { gauge: b, criteria } = summaryOf('pcl5');
  if (!a || !b || !criteria) throw new Error('AUDIT and PCL-5 need gauges, and PCL-5 its criteria');
  const v = standard(win(p, 0.12, 0.55));
  return {
    frame: between('audit', 'pcl5', standard(win(p, 0.16, 0.62))),
    radius: SCORE_CARD.radius,
    title: { ...still('Score'), anchor: 0 },
    gauge: {
      value: mix(a.score, b.score, v),
      share: mix(a.score / a.max, b.score / b.max, v),
      tone: { color: mixTone(a.tone, b.tone, v) },
      max: { from: String(a.max), to: String(b.max), p: win(p, 0.12, 0.45) },
      label: { from: a.label, to: b.label, p: win(p, 0.15, 0.5) },
    },
    subscales: p < 0.36 ? subscales.map((row, i) => {
      const leave = exit(win(p, i * 0.05, 0.2 + i * 0.05));
      return { ...row, presence: { opacity: 1 - leave, y: -6 * leave } };
    }) : undefined,
    criteria: {
      heading: criteria.heading,
      head: { opacity: enter(win(p, 0.32, 0.54)), y: 6 * (1 - enter(win(p, 0.32, 0.54))), rule: enter(win(p, 0.32, 0.67)) },
      rows: criteria.rows.map((row, i) => {
        const rise = enter(win(p, 0.4 + i * 0.07, 0.65 + i * 0.07));
        return { ...row, presence: { opacity: rise, y: 6 * (1 - rise) }, rule: enter(win(p, 0.42 + i * 0.07, 0.7 + i * 0.07)) };
      }),
    },
  };
}

/** Where a chart draws a value: 32px from the card's top to the plot, which runs 0 at its bottom up to max. */
const plotY = (value: number, max: number, plotHeight: number) => 32 + plotHeight - (value / max) * plotHeight;
/** Where a chart sits across the narrower cards this video draws (see script.ts). */
const CHART = chartGeometry(CHART_WIDTH);

/**
 * PCL-5 → GAD-7: the table leaves; the card turns wide and short; the gauge
 * flies to the chart's last check-in, closing into its latest-score badge as it
 * shrinks; the axis and the severity scale draw in, and the line draws to the badge.
 *
 * Note the frame: it widens first and drops to the chart's height later, so the
 * title (24px from the frame's top) never meets the gauge while the frame
 * shrinks in height. Any source card taller than the chart needs the same.
 */
function toGad7(p: number): Hub {
  const { gauge: a, criteria } = summaryOf('pcl5');
  const chart = chartOf('gad7');
  if (!a || !criteria) throw new Error('PCL-5 needs a gauge and criteria');
  const latest = chart.series[0]?.values.at(-1) ?? 0;
  const band = chart.bands?.find(b => latest >= b.min && latest <= b.max);
  const widen = standard(win(p, 0.1, 0.5));
  const lower = standard(win(p, 0.22, 0.66));
  const pclRect = sized('pcl5');
  const gadRect = sized('gad7');
  const frame = centered({ width: mix(pclRect.width, gadRect.width, widen), height: mix(pclRect.height, gadRect.height, lower) });

  const arcFrom = { x: CENTER.x, y: pclRect.y + SCORE_CARD.gaugeY + GAUGE.cy };
  const numberFrom = { x: CENTER.x, y: pclRect.y + SCORE_CARD.gaugeY + 52 };
  const badge = { x: gadRect.x + CHART.lastX, y: gadRect.y + plotY(latest, chart.max, chart.plotHeight) };
  const fly = win(p, 0.12, 0.6);
  const across = glide(fly);
  const down = glide(win(p, 0.16, 0.6));
  const shrink = glide(win(p, 0.14, 0.6));
  const close = glide(win(p, 0.12, 0.5));
  const at = { x: mix(arcFrom.x, badge.x, across), y: mix(arcFrom.y, badge.y, down) };
  const tone = mixTone(a.tone, band?.tone ?? 'lemon', standard(win(p, 0.15, 0.55)));
  const flying = p > 0 && p < 0.6;

  return {
    frame,
    radius: mix(SCORE_CARD.radius, 4, widen),
    title: { from: 'Score', to: chart.title, p: win(p, 0.18, 0.45), anchor: settle(win(p, 0.12, 0.55)) },
    gauge: p < 0.14 ? { value: a.score, share: p === 0 ? a.score / a.max : 0, track: p === 0 ? 1 : 0, valueOpacity: p === 0 ? 1 : 0, endsOpacity: 1 - win(p, 0, 0.12), labelOpacity: 1 - win(p, 0, 0.12), tone: a.tone, max: still(String(a.max)), label: still(a.label) } : undefined,
    flight: flying ? {
      center: at,
      radius: GAUGE.radius * Math.pow(11 / GAUGE.radius, shrink),
      stroke: mix(GAUGE.stroke, 2, shrink),
      from: GAUGE.from,
      sweep: mix(GAUGE.sweep * (a.score / a.max), 360, close),
      color: tone,
      track: 1 - win(p, 0.08, 0.3),
      fill: win(p, 0.44, 0.58),
      number: {
        value: mix(a.score, latest, standard(win(p, 0.15, 0.55))),
        at: { x: mix(numberFrom.x, badge.x, across), y: mix(numberFrom.y, badge.y, glide(win(p, 0.1, 0.46))) },
        scale: mix(1, 12 / 32, shrink),
        bold: shrink > 0.5,
        ink: shrink,
      },
    } : undefined,
    criteria: p < 0.24 ? {
      heading: criteria.heading,
      head: { opacity: 1 - exit(win(p, 0.12, 0.22)) },
      rows: criteria.rows.map((row, i) => {
        const leave = exit(win(p, (criteria.rows.length - 1 - i) * 0.035, 0.1 + (criteria.rows.length - 1 - i) * 0.035));
        return { ...row, presence: { opacity: 1 - leave, y: 4 * leave } };
      }),
    } : undefined,
    chart: p > 0.14 ? {
      chart,
      reveal: win(p, 0.55, 0.97),
      parts: { title: 0, stats: win(p, 0.36, 0.58), axis: win(p, 0.15, 0.62), months: win(p, 0.36, 0.56), bands: win(p, 0.38, 0.76), badge: p >= 0.6 ? 1 : 0 },
      stats: still(chart),
    } : undefined,
  };
}

/**
 * GAD-7 → ASRS-v1.1: the scale rescales from 21 to 18 as the card grows, the
 * line becomes ASRS's total, and Part A and Part B peel off it; the severity
 * scale gives way to the legend.
 */
function toAsrs(p: number): Hub {
  const a = chartOf('gad7');
  const b = chartOf('asrs');
  const m = standard(win(p, 0.1, 0.6));
  const plotHeight = mix(a.plotHeight, b.plotHeight, m);
  const max = mix(a.max, b.max, m);
  const valueAt = (y: number) => ((32 + plotHeight - y) / plotHeight) * max;
  const [gadTotal] = a.series;
  const [total, partA, partB] = b.series;
  if (!gadTotal || !total || !partA || !partB) throw new Error('ASRS needs a total and two parts');
  // Pixel heights, so each line moves straight from where it's drawn to where it lands.
  const totalY = (i: number) => mix(plotY(gadTotal.values[i] ?? 0, a.max, a.plotHeight), plotY(total.values[i] ?? 0, b.max, b.plotHeight), m);
  const peel = (part: typeof partA, q: number) => ({ ...part, values: part.values.map((v, i) => valueAt(mix(totalY(i), plotY(v, b.max, b.plotHeight), q))) });
  const oldTicks = new Set(a.ticks);
  const newTicks = new Set(b.ticks);
  const ticks = [...new Set([...a.ticks, ...b.ticks])].sort((x, y) => x - y).map(value => ({
    value,
    opacity: oldTicks.has(value) && newTicks.has(value) ? 1 : oldTicks.has(value) ? 1 - win(p, 0.1, 0.4) : win(p, 0.3, 0.65),
  }));
  const chart: MeasureChart = {
    ...b,
    plotHeight,
    max,
    bands: a.bands,
    // Each part leaves the total quickly and settles slowly, so it never lies on the line long enough to tint it.
    series: [{ ...total, values: total.values.map((_, i) => valueAt(totalY(i))) }, peel(partA, enter(win(p, 0.32, 0.86))), peel(partB, enter(win(p, 0.42, 0.96)))],
  };
  return {
    frame: { ...centered({ width: CHART_WIDTH, height: chartHeight(chart) }) },
    radius: 4,
    title: { from: a.title, to: b.title, p: win(p, 0.08, 0.42), anchor: 1 },
    chart: {
      chart,
      reveal: 1,
      ticks,
      // A part shows only once it has come away from the total.
      seriesOpacity: { total: 1, partA: win(p, 0.34, 0.42), partB: win(p, 0.44, 0.52) },
      parts: { title: 0, bands: 1 - win(p, 0, 0.35), badge: 1 - exit(win(p, 0, 0.22)), legend: win(p, 0.55, 1) },
      stats: { from: a, to: b, p: win(p, 0.12, 0.48) },
    },
  };
}

const MORPH_STEPS: Record<(typeof MORPHS)[number], (p: number) => Hub> = { toPhq9, toAudit, toPcl5, toGad7, toAsrs };

type Hover = { hoverAmount: (target: string, fadeIn?: number, fadeOut?: number) => number };

/**
 * The one card at time t: from the first frame until the library unfolds out
 * of it, and again once the library has folded back into it. While it's C-SSRS, its dots show the
 * cursor's hover; the tooltip fades in and out over 0.15 s and glides between
 * dots as one dot's hover hands over to the next.
 */
export function hubAt(s: Script, t: number, { hoverAmount }: Hover): Hub | undefined {
  const hub = morphAt(s, t);
  if (!hub?.risk) return hub;
  return { ...hub, risk: { ...hub.risk, hover: hub.risk.tones.map((_, i) => hoverAmount(`risk:${i}`, 0.15)) } };
}

function morphAt(s: Script, t: number): Hub | undefined {
  // The library has the stage from the unfold until it has folded back into C-SSRS.
  if (t >= s.time('fold.end')) return toPhq9(0);
  if (t >= s.time('unfold')) return undefined;
  let hub: Hub | undefined;
  for (const morph of MORPHS) {
    if (t < s.time(morph)) {
      hub = hub ?? MORPH_STEPS[morph](0);
      break;
    }
    hub = MORPH_STEPS[morph](s.progress(morph, t));
  }
  if (!hub) throw new Error('No morphs');
  return hub;
}

/** A card of the library, drawn by itself at its own size: while it unfolds, rests and folds. */
export type LibraryCard = {
  id: LibraryId;
  /** Where its center is, in world coordinates. */
  center: Point;
  /** The whole card shrinks behind the card it comes out of or folds into, and grows back out of it. */
  scale: number;
  opacity: number;
  /** Motion blur in px while it travels fast. */
  blur: number;
};

/** Motion blur for a card moving at `speed` px a second: none below 500, 2px from 1200. */
const motionBlur = (speed: number) => 2 * clamp01((speed - 500) / 700);

const centerOf = (rect: Rect): Point => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
/** The scale at which a card fits inside another, a little inside its edges, so it can hide behind it. */
const fitInside = (id: CardId, host: CardId) => {
  const card = sizeOf(CARDS[id]);
  const room = sizeOf(CARDS[host]);
  return 0.94 * Math.min(1, room.width / card.width, room.height / card.height);
};
/** Zooms read even when the scale moves in log space. */
const mixScale = (a: number, b: number, p: number) => a * Math.pow(b / a, p);

/**
 * The unfold replays the morphs backwards: each card comes out from under the
 * card it became. ASRS-v1.1, the one card's last form, leads. AUDIT-C Plus 3,
 * which the morphs never show, comes out of AUDIT, whose bars it shares.
 */
const UNFOLD_FROM: Partial<Record<LibraryId, LibraryId>> = { gad7: 'asrs', pcl5: 'gad7', audit: 'pcl5', phq9: 'audit', cssrs: 'phq9', auditc: 'audit' };
/** When each card sets off, in seconds into the unfold: the story backwards, 0.1 s apart, AUDIT-C Plus 3 last. */
const UNFOLD_AT: Record<LibraryId, number> = { asrs: 0, gad7: 0.1, pcl5: 0.2, audit: 0.3, phq9: 0.4, cssrs: 0.5, auditc: 0.58 };
/** The fold runs the story forwards into the middle, so C-SSRS, the first measure, lands last and on top. */
const FOLD_AT: Record<LibraryId, number> = { asrs: 0, gad7: 0.09, pcl5: 0.18, auditc: 0.23, audit: 0.27, phq9: 0.36, cssrs: 0.45 };
/** Each card's own trip, in seconds. */
const UNFOLD_TRAVEL = 0.75;
const FOLD_TRAVEL = 0.7;
/** Cards landing in the library pass their place by about 2% and settle back. */
const land = spring(6.5, 0.2);

const depthOf = (id: LibraryId): number => {
  const parent = UNFOLD_FROM[id];
  return parent ? depthOf(parent) + 1 : 0;
};

/**
 * A card partway out of the unfold, `e` seconds in. It rides under the card it
 * comes from, fitted inside it, until it sets off; then it heads for its place
 * from wherever that card is now, so it peels away along a curve instead of
 * sliding out of one fixed point.
 */
function unfolding(id: LibraryId, e: number): Omit<LibraryCard, 'blur'> {
  const parent = UNFOLD_FROM[id];
  const q = clamp01((e - UNFOLD_AT[id]) / UNFOLD_TRAVEL);
  const k = land(q);
  const slot = centerOf(slotOf(id));
  if (!parent) return { id, center: mixPoint(CENTER, slot, k), scale: 1, opacity: 1 };
  const from = unfolding(parent, e);
  // Unseen until it sets off, so cards waiting underneath don't darken the stack's shadow.
  return { id, center: mixPoint(from.center, slot, k), scale: mixScale(from.scale * fitInside(id, parent), 1, k), opacity: win(q, 0, 0.12) };
}

/** A card with its motion blur, from how far it moves in the 20 ms around `e`. */
function blurred(card: Omit<LibraryCard, 'blur'>, at: (e: number) => Point, e: number): LibraryCard {
  const a = at(e - 0.01);
  const b = at(e + 0.01);
  return { ...card, blur: motionBlur(Math.hypot(b.x - a.x, b.y - a.y) / 0.02) };
}

/**
 * The library cards at time t, bottom first. Once the one card has become
 * ASRS-v1.1, the library unfolds out of it, the morphs backwards; it rests
 * there, the last shot; then each card folds into the middle in the story's
 * order, shrinking to fit behind C-SSRS, which lands last, on top, and the
 * loop starts again.
 */
export function libraryAt(s: Script, t: number): LibraryCard[] {
  if (t < s.time('unfold') || t >= s.time('fold.end')) return [];
  if (t >= s.time('unfold.end') && t < s.time('fold')) return LIBRARY_IDS.map(id => ({ id, center: centerOf(slotOf(id)), scale: 1, opacity: 1, blur: 0 }));

  if (t >= s.time('fold')) {
    const e = t - s.time('fold');
    const last = clamp01((e - FOLD_AT.cssrs) / FOLD_TRAVEL);
    const folding = (id: LibraryId, at: number) => mixPoint(centerOf(slotOf(id)), CENTER, settle(clamp01((at - FOLD_AT[id]) / FOLD_TRAVEL)));
    const cards = LIBRARY_IDS.map(id => {
      const k = settle(clamp01((e - FOLD_AT[id]) / FOLD_TRAVEL));
      // The rest fade once C-SSRS has covered them.
      const card = { id, center: folding(id, e), scale: mixScale(1, id === 'cssrs' ? 1 : fitInside(id, 'cssrs'), k), opacity: id === 'cssrs' ? 1 : 1 - win(last, 0.75, 1) };
      return blurred(card, at => folding(id, at), e);
    });
    // In the story's order, so each card lands on the one before it.
    return cards.sort((a, b) => FOLD_AT[a.id] - FOLD_AT[b.id]);
  }

  // Deepest first, so each card comes out from under the one it became.
  const e = t - s.time('unfold');
  return LIBRARY_IDS.map(id => blurred(unfolding(id, e), at => unfolding(id, at).center, e)).sort((a, b) => depthOf(b.id) - depthOf(a.id));
}

import { cubicBezier, spring, timeline, type Rect, type Shots } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { asrsChart, auditCPlus3Score, auditScore, cssrsScore, gad7Chart, pcl5Score, phq9Score, scoreCardSize, type MeasureChart, type ScoreSummary } from '@portfolio/ui-simplepractice';

// World units are real UI pixels: every card at the size SimplePractice draws it.
// 1600 × 1200 holds the whole library, the five score cards and both charts, with room around it.
export const WORLD = { width: 1600, height: 1200 };
/** Where the one card sits while it changes: the middle of the library, charts included. */
export const CENTER = { x: 800, y: 600 };

/** A chart card's height: 32 above the plot, the plot, then the month labels and 24 below. */
export const chartHeight = (chart: MeasureChart) => 32 + chart.plotHeight + 12 + 16 + 24;
/**
 * Trend charts are 720 wide here, not the product's 860. Patrick's call: at 860,
 * set in the Measures tab's page, they looked too wide beside the score cards.
 * The plot takes most of the difference (see chartGeometry).
 */
export const CHART_WIDTH = 720;

/** A card the video shows: a measure's score card or its trend chart. */
export type Card = { id: string; kind: 'score'; summary: ScoreSummary } | { id: string; kind: 'chart'; chart: MeasureChart };

const score = (summary: ScoreSummary): Card => ({ id: summary.id, kind: 'score', summary });
const chart = (chart: MeasureChart): Card => ({ id: chart.id, kind: 'chart', chart });

export const CARDS = {
  cssrs: score(cssrsScore),
  phq9: score(phq9Score),
  audit: score(auditScore),
  auditc: score(auditCPlus3Score),
  pcl5: score(pcl5Score),
  gad7: chart(gad7Chart),
  asrs: chart(asrsChart),
} satisfies Record<string, Card>;
export type CardId = keyof typeof CARDS;

export const sizeOf = (card: Card) => (card.kind === 'score' ? scoreCardSize(card.summary) : { width: CHART_WIDTH, height: chartHeight(card.chart) });

/**
 * The one card's stages, in the order that builds up: each measure grows on the
 * last. It opens on the smallest card and ends on ASRS-v1.1, the library's
 * widest chart, which every other card fits behind when the library comes out
 * of it.
 */
export const STAGES: readonly CardId[] = ['cssrs', 'phq9', 'audit', 'pcl5', 'gad7', 'asrs'];

/** Figma's frame "Score mockups" is 1350 × 616; PCL-5 runs 8px past it here (see spec.md). */
const FIVE = { width: 1350, height: 624 };
const GAP = 32;
/** The two charts sit side by side under the five, 32px apart; that row is the library's widest part. */
const ROW_WIDTH = CHART_WIDTH * 2 + GAP;
/** The five are centered over the row, so the row overhangs them evenly on both sides. */
const FIVE_X = (ROW_WIDTH - FIVE.width) / 2;
/** The five score cards, exactly Patrick's Figma frame: three staggered columns, 32px apart, each card's top-left from the frame's. */
const SCORES = {
  cssrs: { x: FIVE_X + 194, y: 48 },
  pcl5: { x: FIVE_X, y: 240 },
  auditc: { x: FIVE_X + 590, y: 0 },
  phq9: { x: FIVE_X + 590, y: 328 },
  audit: { x: FIVE_X + 986, y: 164 },
} satisfies Partial<Record<CardId, { x: number; y: number }>>;

/**
 * A chart's top, 32px under the lowest of the five above it, so each chart
 * tucks up into the stagger the way Figma's own columns do instead of both
 * hanging from PCL-5, the lowest card, and leaving a band of empty card under
 * PHQ-9 and AUDIT (Patrick, October 5).
 */
const tuckedUnder = (x: number, width: number) =>
  GAP + Math.max(...(Object.keys(SCORES) as (keyof typeof SCORES)[]).filter(id => SCORES[id].x < x + width && SCORES[id].x + sizeOf(CARDS[id]).width > x).map(id => SCORES[id].y + sizeOf(CARDS[id]).height));

/**
 * The library at rest: the five, with the charts under them in the story's
 * order, GAD-7 under PCL-5 on the left and ASRS-v1.1 under PHQ-9 and AUDIT on
 * the right. The whole is centered on CENTER. Leaving GAD-7 out was tried, so
 * the empty corners couldn't read as a pinwheel, and left too much empty space
 * on the left; Patrick kept both (October 6).
 */
const LIBRARY = {
  ...SCORES,
  gad7: { x: 0, y: tuckedUnder(0, CHART_WIDTH) },
  asrs: { x: CHART_WIDTH + GAP, y: tuckedUnder(CHART_WIDTH + GAP, CHART_WIDTH) },
} satisfies Record<CardId, { x: number; y: number }>;
const LIBRARY_SIZE = { width: ROW_WIDTH, height: Math.max(LIBRARY.gad7.y + sizeOf(CARDS.gad7).height, LIBRARY.asrs.y + sizeOf(CARDS.asrs).height) };
const LIBRARY_ORIGIN = { x: CENTER.x - LIBRARY_SIZE.width / 2, y: CENTER.y - LIBRARY_SIZE.height / 2 };
export type LibraryId = keyof typeof LIBRARY;
export const LIBRARY_IDS = Object.keys(LIBRARY) as LibraryId[];

export const slotOf = (id: LibraryId): Rect => {
  const { width, height } = sizeOf(CARDS[id]);
  const slot = LIBRARY[id];
  return { x: LIBRARY_ORIGIN.x + slot.x, y: LIBRARY_ORIGIN.y + slot.y, width, height };
};

/** A card of the given size centered on CENTER. */
export const centered = (size: { width: number; height: number }): Rect => ({ x: CENTER.x - size.width / 2, y: CENTER.y - size.height / 2, width: size.width, height: size.height });

const LIBRARY_RECT: Rect = { ...LIBRARY_ORIGIN, ...LIBRARY_SIZE };

/**
 * Where the cursor goes after the risk dots and comes back from. It's off the
 * card at every size, even in the wide shot on a full screen.
 */
export const OFFSTAGE = { x: 980, y: 1500 };
/** Where the cursor rests under C-SSRS's Low dot, in its 28px cell: the loop's first frame. */
export const PARK = { x: 0.3, y: 1.55 };
/**
 * On a dot, a touch off center, as real hovers are, and a little high, so the
 * pointer's body ends above the label of the tooltip centered under the dot.
 */
const ON_DOT = { x: 0.46, y: 0.44 };
/** The site's exit curve: a gentle start that speeds up, for the cursor leaving. */
const letGo = cubicBezier(...motionTokens.easing.exit.value);

/**
 * One take. It opens close on the library's smallest card, C-SSRS, with the
 * cursor resting under its dots. The cursor points at each risk level in turn,
 * low to high, each dot's tooltip naming the level, then eases away. The card
 * becomes each measure in turn, each step growing on the last: PHQ-9's gauge
 * rescales into AUDIT's, the domains leave for PCL-5's table, and the table's
 * gauge flies to GAD-7's latest score, which splits into ASRS's parts. The
 * camera then rises and the library unfolds out of the one card, the story
 * backwards: ASRS travels to its place and GAD-7 peels out from under it, PCL-5
 * from under GAD-7, and so on back to C-SSRS. The library holds: the last shot.
 * To loop, the cards fold back into the middle in the story's order, C-SSRS
 * landing on top, as the camera pushes in and the cursor rises back to rest
 * under the dots: the first frame. Durations are relative: lengthening a hold
 * shifts everything after it.
 */
// Holds between chapters are short on purpose (Patrick, October 5): the morphs
// carry the piece, and a measure only needs to settle long enough to register.
// The morphs end on long settling curves, so each hold reads about 0.2 s longer
// than its number. They move like the other MBC videos, on springs that never
// overshoot; the ninth and tenth passes' quicker, more expressive morphs read
// as a different kind of motion (Patrick, October 6). The hover beat, the
// unfold, the fold and the push in are the ninth pass's.
export const script = timeline()
  // Each hover is deliberate: the cursor rests beside the Low dot, then enters
  // it. The rest gives a first-time viewer a moment to read the card. The
  // pauses differ, as a hand's do: longest on the card's own level and on High,
  // the one a clinician acts on.
  .wait(0.35)
  .move('risk:0', { id: 'pointLow', duration: 0.2, anchor: ON_DOT, arc: 0 })
  .wait(0.4)
  .move('risk:1', { id: 'pointModerate', duration: 0.24, anchor: ON_DOT, arc: 0.04 })
  .wait(0.32)
  .move('risk:2', { id: 'pointHigh', duration: 0.28, anchor: ON_DOT, arc: -0.04 })
  .wait(0.42)
  // The cursor eases away down off the card, gathering speed as a hand does
  // when it lets go; the card starts changing as it goes.
  .label('leave')
  .move('offstage', { id: 'drop', at: 'leave', duration: 0.85, arc: 0.04, ease: letGo })
  .wait(0.25)
  // The morphs vary in pace with how much changes: PHQ-9 to AUDIT is quick, the
  // gauge's flight into GAD-7's badge, the piece's best move, takes its time.
  .span('toPhq9', 1.15)
  .camera('phq9', { at: 'toPhq9', duration: 0.6 })
  .wait(0.35)
  .span('toAudit', 0.95)
  .camera('audit', { at: 'toAudit', duration: 0.6 })
  .wait(0.35)
  .span('toPcl5', 1.15)
  .camera('pcl5', { at: 'toPcl5+0.14', duration: 0.6 })
  // The table has the most to read.
  .wait(0.55)
  .span('toGad7', 1.9)
  .camera('gad7', { at: 'toGad7+0.1', duration: 0.75 })
  .wait(0.4)
  .span('toAsrs', 1.2)
  .camera('asrs', { at: 'toAsrs+0.1', duration: 0.55 })
  .wait(0.55)
  // The library starts unfolding in the camera's last, nearly still 0.3 s, so
  // the two read as one gesture without a dead stop between them.
  .camera('wide', { id: 'pullBack', at: '+0', duration: 1.05 })
  .wait(0.75)
  .span('unfold', 1.35)
  // The library, the last shot. Seven cards at the wide shot's scale take longer to read than five.
  .wait(1.8)
  .label('library')
  // Back to the first frame: the fold, and the push in to C-SSRS as it lands.
  .span('fold', 1.15)
  .camera('cssrs', { id: 'pushIn', at: 'fold.end-0.35', duration: 0.95 })
  // The cursor rises toward where the camera is going and comes to rest under
  // the Low dot just before the loop's end, on a firm spring, so it's still when
  // the loop starts again. On the default cursor spring it was still moving at
  // 280 px/s on the last frame and stopped dead on the first.
  .move('risk:0', { id: 'return', at: 'pushIn+0.1', duration: 0.75, anchor: PARK, arc: -0.04, ease: spring(7) })
  .build();

/** The morphs, in order: each takes the card from one stage to the next. */
export const MORPHS = ['toPhq9', 'toAudit', 'toPcl5', 'toGad7', 'toAsrs'] as const;

/** The one card with a margin around it, centered like the card so the camera only zooms. */
const around = (id: CardId) => {
  const size = sizeOf(CARDS[id]);
  const width = Math.max(size.width + 36, 412);
  const height = size.height + 48;
  return { x: CENTER.x - width / 2, y: CENTER.y - height / 2, width, height };
};

// One set of shots at every card size. The library's wide shot stops at 100%.
// Each single card is a close shot at up to 125%, the Saywave videos' close-up
// scale: at true size the small cards sat in an empty card (Patrick, October 9,
// 2026: the videos should fill more of the card). Phones pull back to fit.
export const shots: Shots = {
  wide: { rect: LIBRARY_RECT, pad: 24 },
  ...Object.fromEntries(STAGES.map(id => [id, { rect: around(id), scale: 1.25 }])),
};

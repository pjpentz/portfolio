import { timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { auditHeroResults, scoreCardSize, type ScoreSummary } from '@portfolio/ui-simplepractice';

// World units are real UI pixels. The world is the demo card at the 896 × 672
// design size, with the score card in the middle of it.
export const WORLD = { width: 896, height: 672 };
export const CENTER: Point = { x: WORLD.width / 2, y: WORLD.height / 2 };

/** The results in the order the loop shows them, Figma's first. */
export const RESULTS = auditHeroResults;

const first = RESULTS[0];
if (!first) throw new Error('The MBC hero needs a result to show');
const size = scoreCardSize(first);
/** The score card, centered. Every AUDIT result has the same parts, so it never changes size. */
export const CARD: Rect = { x: CENTER.x - size.width / 2, y: CENTER.y - size.height / 2, ...size };

const total = (result: ScoreSummary) => result.gauge?.score ?? 0;

/** Seconds each result rests before the next change starts. */
export const HOLD = 1;
/** The loop opens partway into the first result's rest, so its seam falls inside a still card. */
const LEAD = 0.8;

/**
 * Each change opens with a press, as in Patrick's reference: the card gives
 * DEPTH over DOWN seconds and springs back over UP.
 */
export const PRESS = { DEPTH: 0.03, DOWN: 0.12, UP: 0.4 } as const;

/**
 * A change, in seconds from its start. The gauge sets out at the bottom of the
 * press and sweeps for GAUGE, plus 20 ms for each point the score moves. The
 * bars follow from ROWS, one ROW_STEP after another, each over ROW.
 */
export const CHANGE = { GAUGE_AT: PRESS.DOWN, GAUGE: 0.6, PER_POINT: 0.015, ROWS: 0.24, ROW_STEP: 0.06, ROW: 0.5 } as const;

/** How long the gauge sweeps between two results: a long sweep takes a little longer, as a charting library's would. */
export const gaugeSeconds = (from: ScoreSummary, to: ScoreSummary) => CHANGE.GAUGE + CHANGE.PER_POINT * Math.abs(total(to) - total(from));

/** A change lasts until the card is back and the last bar has landed. */
const changeSeconds = (from: ScoreSummary, to: ScoreSummary) => {
  const rows = to.subscales?.length ?? 0;
  return Math.max(PRESS.DOWN + PRESS.UP, CHANGE.GAUGE_AT + gaugeSeconds(from, to), CHANGE.ROWS + (rows - 1) * CHANGE.ROW_STEP + CHANGE.ROW);
};

/**
 * Directed from Patrick's Figma, with no recording. One AUDIT score card changes
 * from one result to the next, back to the first. Each change opens with a
 * quick press, and the new result comes in on the release, top to bottom: the
 * gauge sweeps to the new score as the number counts and the zone changes, then
 * the three domain bars follow, one after another. Between changes the card
 * holds still. No cursor, no camera moves. The seam is inside the first
 * result's rest.
 */
function build() {
  let t = timeline().wait(LEAD);
  RESULTS.forEach((result, i) => {
    const next = RESULTS[(i + 1) % RESULTS.length] ?? result;
    t = t.span(`change${i}`, changeSeconds(result, next)).wait(i === RESULTS.length - 1 ? HOLD - LEAD : HOLD);
  });
  return t.build();
}

export const script = build();

/** How many changes the loop makes: one into each result after the first, and one back to it. */
export const CHANGES = RESULTS.length;

/**
 * The still at rest, and where a visitor's first play begins: the fourth result,
 * in Zone III's orange, 0.7 s before it changes (Patrick, November 25, 2026: the
 * card opens on orange, which reads on white and leads into the Music button's
 * colour, rather than Figma's lemon result, 15 in Zone II). The loop and its order
 * are the same; it only starts at another place in it. A hover lifts the card over
 * half a second, so the lift settles before the first press. Pressed any sooner,
 * the card went up and straight back down.
 */
export const REST_TIME = script.time('change3') - 0.7;

/**
 * Stretches a paused card may rest on: every result at rest, from the end of
 * the change into it to the start of the change out. The first result's rest
 * wraps across the loop's seam, so it's two windows.
 */
export const REST_WINDOWS: readonly (readonly [number, number])[] = [
  [0, script.time('change0')],
  ...Array.from({ length: CHANGES - 1 }, (_, i) => [script.time(`change${i}.end`), script.time(`change${i + 1}`)] as const),
  [script.time(`change${CHANGES - 1}.end`), script.duration],
];

/**
 * One shot at every card size: the card at two-thirds of the frame's height,
 * as Patrick's old home page set it on its card. On the 640 home card that
 * shows the card at 90%; on the 896 project hero it stops at true size, where
 * 125% looked zoomed in (Patrick, October 9, 2026), and larger cards show more
 * around it. The card sits just above the middle, 45% of the spare height over
 * it and 55% under it. It sat at 40%, for a name pill on the phone card that's
 * since gone, and on the home card that read as too high (Patrick, November
 * 30, 2026).
 */
const FRAME_HEIGHT = CARD.height * 1.5;
const FRAME_WIDTH = (FRAME_HEIGHT * 4) / 3;
const ABOVE = (FRAME_HEIGHT - CARD.height) * 0.45;
export const shots: Shots = {
  card: {
    rect: { x: CENTER.x - FRAME_WIDTH / 2, y: CARD.y - ABOVE, width: FRAME_WIDTH, height: FRAME_HEIGHT },
    scale: 1,
  },
};

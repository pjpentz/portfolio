import { clamp01, mix, spring } from '@portfolio/demo-engine';

/** The rail's active background as its top and bottom edge, in frame y. */
export type Pill = { top: number; bottom: number };

/** The hover's height. The active background keeps it, resting or moving. */
export const PILL_HEIGHT = 40;

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/**
 * The first pass, kept in the studio for comparison: the leading edge reaches
 * out first and the trailing edge catches up, so the pill stretches toward its
 * new item and settles back to one row. Patrick found it too big on long moves.
 * progress runs 0..1 over the whole move.
 */
export function stretch(fromY: number, toY: number, progress: number): Pill {
  const p = clamp01(progress);
  const lead = easeOut(clamp01(p / 0.7));
  const trail = easeInOut(clamp01((p - 0.22) / 0.78));
  const down = toY >= fromY;
  const leadY = mix(fromY, toY, lead);
  const trailY = mix(fromY, toY, trail);
  return down
    ? { top: trailY, bottom: leadY + PILL_HEIGHT }
    : { top: leadY, bottom: trailY + PILL_HEIGHT };
}

/** A product's spring: quick off the mark, long to settle. */
const travel = spring(6);
/**
 * The spring is normalized to land at 1, so it reaches its mark still moving
 * and stops dead. Running its clock a touch ahead and bringing the clock to rest
 * at the end lets it touch down at zero speed. From Calendar to Inbox it stays
 * within 3px of the plain spring.
 */
const settle = (p: number) => p + p ** 6 * (1 - p);

/**
 * The active background gliding to another item as one piece, at the hover's
 * size the whole way. Only its position moves: it leaves on a spring and lands
 * exactly on the new item at zero speed. progress runs 0..1 over the whole move.
 */
export function glide(fromY: number, toY: number, progress: number): Pill {
  return pillAt(mix(fromY, toY, travel(settle(clamp01(progress)))));
}

/** The ways the pill can travel, for comparing them. */
export const PILL_MOTIONS = { glide, stretch } as const;
export type PillMotion = keyof typeof PILL_MOTIONS;

/** A still pill on one item. */
export const pillAt = (y: number): Pill => ({ top: y, bottom: y + PILL_HEIGHT });

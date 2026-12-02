import { cubicBezier, type Toggle } from '@portfolio/demo-engine';
import { MOTION } from './vendor/common/overlayGeometry.ts';

/**
 * The product animates its overlay with CSS transitions. A demo can't run
 * transitions (they ignore the timeline), so each one becomes a value derived
 * from time: which way it is heading and how long ago it started.
 *
 * `since` is seconds since `on` last changed. Infinity means it has always been
 * that way, so every transition built from it is settled.
 */
export type Tween = Toggle;

export const at = (on: boolean): Tween => ({ on, since: Infinity });

/** MOTION.easing, the overlay's own curve: cubic-bezier(0.2, 0, 0, 1). */
export const overlayEase = cubicBezier(0.2, 0, 0, 1);
/** Tailwind's default transition-timing-function, used by classes such as `transition-opacity`. */
export const tailwindEase = cubicBezier(0.4, 0, 0.2, 1);

/**
 * The value a CSS transition between 0 and 1 shows: 1 when settled on, 0 when
 * settled off, eased in between. Assumes each transition starts from the other
 * end, which holds whenever a change outlasts its duration.
 */
export function tween(value: Tween, ms: number, ease: (p: number) => number = overlayEase): number {
  const p = ease(Math.min(1, Math.max(0, (value.since * 1000) / ms)));
  return value.on ? p : 1 - p;
}

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

export { MOTION };

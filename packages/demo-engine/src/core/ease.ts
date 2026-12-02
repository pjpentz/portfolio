import { clamp01 } from './math.ts';

/** Maps linear progress (0..1) to eased progress. Always returns 0 at 0 and 1 at 1. */
export type Ease = (p: number) => number;

export const linear: Ease = p => clamp01(p);

/** Symmetric soft start and stop. */
export const smooth: Ease = n => {
  const p = clamp01(n);
  return p * p * (3 - 2 * p);
};

/**
 * A spring released from rest, normalized to land at 1.
 * Critically damped by default: it starts gently, peaks early (at p = 1/k) and
 * settles with a long tail. This is the shape screen recorders like FocuSee and
 * Screen Studio give zooms and cursor moves. Larger k means a quicker, snappier
 * start. `bounce` (0..0.9) lowers the damping as Motion's spring option does,
 * so the value passes 1 and settles back: 0.25 overshoots by about 3%.
 */
export function spring(k = 7.4, bounce = 0): Ease {
  const zeta = 1 - Math.min(0.9, Math.max(0, bounce));
  if (zeta >= 1) {
    const end = 1 - (1 + k) * Math.exp(-k);
    return n => {
      const p = clamp01(n);
      if (p === 1) return 1;
      return (1 - (1 + k * p) * Math.exp(-k * p)) / end;
    };
  }
  // Underdamped: k is the natural frequency, so the decay and the ring share it.
  const ring = k * Math.sqrt(1 - zeta * zeta);
  const raw = (p: number) => 1 - Math.exp(-zeta * k * p) * (Math.cos(ring * p) + ((zeta * k) / ring) * Math.sin(ring * p));
  // What's left of the swing at the end is spread over the whole curve, so it lands exactly.
  const rest = 1 - raw(1);
  return n => {
    const p = clamp01(n);
    if (p === 1) return 1;
    return raw(p) + rest * p;
  };
}

/** Recorded hand movements peak early and decelerate into the target. Fitted to the GummyGrab FocuSee log. */
export const cursorEase = spring(4.5);
/** Camera pullbacks: quick middle, soft settle. */
export const cameraEase = spring(7.4);

/**
 * A CSS cubic-bezier() curve, such as the portfolio's motion tokens
 * (`motionTokens.easing.enter.value`), so a scene can move like the site.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  const slope = (a: number, b: number, t: number) => 3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
  return n => {
    const x = clamp01(n);
    if (x === 0 || x === 1) return x;
    // Newton's method on x(t) = x, falling back to bisection where the slope is flat.
    let t = x;
    for (let i = 0; i < 8; i++) {
      const error = at(x1, x2, t) - x;
      if (Math.abs(error) < 1e-6) return at(y1, y2, t);
      const d = slope(x1, x2, t);
      if (Math.abs(d) < 1e-6) break;
      t -= error / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      const value = at(x1, x2, t);
      if (Math.abs(value - x) < 1e-6) break;
      if (value < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return at(y1, y2, t);
  };
}

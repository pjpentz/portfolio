// The cover's moments as pure functions of time, ported from the itinerary's
// own animations (offsite-itinerary.html, "Hero illustration" script) so every
// offsite scene moves the art the way the page does. Each takes the seconds
// since the moment began and returns poses for the cover's props. Keyframes,
// durations and easings are the page's; where the page uses random numbers,
// a seeded generator keeps every frame the same on every play.
import { clamp01, cubicBezier, mix, type Ease } from '@portfolio/demo-engine';
import { mixHex, type Flake, type Pose, type Star } from './Cover.tsx';

const easeInOut = cubicBezier(0.42, 0, 0.58, 1);
const easeOut = cubicBezier(0, 0, 0.58, 1);
const ease = cubicBezier(0.25, 0.1, 0.25, 1);

/** A keyframed value: frames of [offset 0..1, value, easing into the next frame]. */
export function keyframes(frames: readonly (readonly [number, number, Ease?])[], p: number): number {
  const first = frames[0];
  if (!first) return 0;
  if (p <= first[0]) return first[1];
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i], b = frames[i + 1];
    if (!a || !b) continue;
    if (p <= b[0]) return mix(a[1], b[1], (a[2] ?? easeInOut)(clamp01((p - a[0]) / (b[0] - a[0]))));
  }
  return frames[frames.length - 1]?.[1] ?? 0;
}

/** A seeded random generator (mulberry32), so a scene's snow and stars are the same every play. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const phase = (t: number, period: number) => (((t % period) + period) % period) / period;

/** The balloon's idle sway: a 7 s ease-in-out swing the page loops (period set by the scene so its loop is seamless). */
export function balloonSway(t: number, period = 7): Pose {
  const p = phase(t, period);
  const k = p < 0.5 ? easeInOut(p * 2) : 1 - easeInOut((p - 0.5) * 2);
  return { x: 10 * k, y: -16 * k, rotate: mix(-2, 2.5, k) };
}

/** The clouds' slow drift, 40 px either side; the page alternates over 28 s each way. */
export function cloudDrift(t: number, period = 56, reach = 40): Pose {
  const p = phase(t, period);
  const k = p < 0.5 ? easeInOut(p * 2) : 1 - easeInOut((p - 0.5) * 2);
  return { x: mix(-reach, reach, k) };
}

/** The butterfly's wings at rest: they close halfway now and then (keyframes 0, 76%, 85%, 100%). */
export function wingsRest(t: number, period = 7.5): Pose {
  const p = phase(t, period);
  return { scaleX: keyframes([[0, 1], [0.76, 1], [0.85, 0.5], [1, 1]], p) };
}

/** A blink: the eyes squeeze to a tenth and open again, 0.14 s, eased over 0.12 s. Returns 0..1 closed. */
export function blinkAt(since: number): number {
  if (since < 0 || since > 0.26) return 0;
  if (since < 0.12) return easeOut(since / 0.12);
  if (since < 0.14) return 1;
  return 1 - easeOut((since - 0.14) / 0.12);
}

/** The bear's curious head tilt: leans in, lingers, eases back past center and settles, 2.8 s. */
export function headTilt(since: number): Pose {
  if (since < 0 || since > 2.8) return {};
  return { rotate: keyframes([[0, 0, cubicBezier(0.45, 0, 0.4, 1)], [0.26, -8], [0.5, -7, cubicBezier(0.45, 0, 0.25, 1)], [0.84, 1.5], [1, 0]], since / 2.8) };
}

/** The balloon's lift: the burner fires and it rises 40 px, hangs, then drifts back down into its sway, 4.2 s. */
export function balloonLift(since: number): number {
  if (since < 0 || since > 4.2) return 0;
  return keyframes([[0, 0, cubicBezier(0.3, 0, 0.25, 1)], [0.3, -40], [0.45, -36, cubicBezier(0.45, 0, 0.35, 1)], [1, 0]], since / 4.2);
}

/** The burner's flame, 1.2 s for a lift (peak 1.15). */
export function flame(since: number, seconds = 1.2, peak = 1.15): { opacity: number; scale: number } {
  if (since < 0 || since > seconds) return { opacity: 0, scale: 0.4 };
  const p = easeInOut(since / seconds);
  return {
    opacity: keyframes([[0, 0, linearEase], [0.15, 1, linearEase], [0.32, 0.85, linearEase], [0.5, 1, linearEase], [0.7, 0.9, linearEase], [1, 0]], p),
    scale: keyframes([[0, 0.4, linearEase], [0.15, peak, linearEase], [0.32, peak * 0.8, linearEase], [0.5, peak * 1.05, linearEase], [0.7, peak * 0.85, linearEase], [1, 0.5]], p),
  };
}
const linearEase: Ease = p => p;

/** The train swap: it pulls out left over 1.2 s, and 1.3 s later the next one rolls in from the right over 1.6 s. */
export const TRAIN_SWAP = 2.9;
export function trainSwap(since: number): number {
  if (since < 0 || since >= TRAIN_SWAP) return 0;
  if (since < 1.2) return -1300 * cubicBezier(0.55, 0, 1, 0.45)(since / 1.2);
  if (since < 1.3) return -1300;
  return 1300 * (1 - cubicBezier(0.2, 0.8, 0.3, 1)((since - 1.3) / 1.6));
}

/**
 * The butterfly's flight while the train swaps, 4.2 s: it hops up with quick
 * flaps, wanders and bobs, glides down once the next train has stopped and
 * gives two last flaps as it lands.
 */
export const FLIGHT = 4.2;
const FLIGHT_PATH: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 0], [0.06, 2, -7, -6], [0.14, 10, -22, -10], [0.22, 21, -34, -3], [0.3, 34, -45, 6], [0.38, 46, -58, 2], [0.46, 55, -51, -6],
  [0.54, 61, -63, 4], [0.62, 52, -70, -8], [0.7, 38, -61, -4], [0.78, 25, -45, 2], [0.86, 13, -25, 4], [0.93, 4, -8, 2], [0.97, 1, -2, 0], [1, 0, 0, 0],
];
const BEATS: readonly (readonly [number, number])[] = [
  [0, 130], [150, 130], [300, 130], [450, 140], [620, 150], [850, 170], [1100, 170], [1380, 170], [1650, 180], [1950, 180],
  [2250, 180], [2520, 170], [3560, 150], [3760, 150],
];
export function butterflyFlight(since: number): { body: Pose; wings: Pose } | null {
  if (since < 0 || since >= FLIGHT) return null;
  const p = since / FLIGHT;
  const at = (k: 1 | 2 | 3) => keyframes(FLIGHT_PATH.map(f => [f[0], f[k]] as const), p);
  const ms = since * 1000;
  let wing = 1;
  for (const [start, length] of BEATS) {
    if (ms >= start && ms <= start + length) { const q = (ms - start) / length; wing = q < 0.5 ? mix(1, 0.3, q * 2) : mix(0.3, 1, (q - 0.5) * 2); break; }
  }
  return { body: { x: at(1), y: at(2), rotate: at(3) }, wings: { scaleX: wing } };
}

/** The clock tower ringing: it rocks like a bell (0.9 s) and three rings ripple out from its face, 0.28 s apart, 1.2 s each. */
export const CHIME = 0.56 + 1.2;
export function chime(since: number): { rock: Pose; rings: { scale: number; opacity: number }[] } {
  const rock = since >= 0 && since <= 0.9 ? { rotate: keyframes([[0, 0], [0.2, 2.4], [0.45, -1.8], [0.7, 1], [1, 0]], since / 0.9) } : {};
  const rings: { scale: number; opacity: number }[] = [];
  const out = cubicBezier(0.2, 0.6, 0.3, 1);
  for (let i = 0; i < 3; i++) {
    const p = (since - i * 0.28) / 1.2;
    if (p < 0 || p > 1) continue;
    const k = out(p);
    rings.push({ scale: mix(1, 5.5, k), opacity: mix(0.9, 0, k) });
  }
  return { rock, rings };
}

/** A building's squash when its lights switch, 0.46 s. */
export function bounce(since: number, sx = 1.03, sy = 0.95): Pose {
  if (since < 0 || since > 0.46) return {};
  const p = easeOut(since / 0.46);
  return {
    scaleX: keyframes([[0, 1, linearEase], [0.25, sx, linearEase], [0.6, 2 - sx, linearEase], [1, 1]], p),
    scaleY: keyframes([[0, 1, linearEase], [0.25, sy, linearEase], [0.6, 1 + (1 - sy) * 0.7, linearEase], [1, 1]], p),
  };
}

/** One window's light coming up warm like a dimmer, 0.45 s, starting `delay` in. Going off is instant. */
export function lightUp(since: number, delay: number): number {
  return easeOut(clamp01((since - delay) / 0.45));
}

/**
 * Snow, as the page makes it: each flake fades in as it starts to fall from
 * the top, sways on the way down and melts near the ground. `spread` is how
 * long new flakes keep starting. Returns the flakes at `since` and how long
 * the whole fall lasts.
 */
export function snowfall(seed: number, count: number, spread: number, size = 1) {
  const rnd = seeded(seed);
  const r = (a: number, b: number) => a + rnd() * (b - a);
  const flakes = Array.from({ length: count }, () => {
    const x = r(-100, 1300), y = 36 + r(-4, 24), fall = r(430, 472) - y;
    return { x, y, fall, dur: (fall * r(8, 10.5)) / 1000, delay: r(0, spread), drift: r(-30, 30), amp: r(3, 8), ph: r(0, 6.3), radius: r(1.8, 3.6) * size };
  });
  const lasts = Math.max(...flakes.map(f => f.delay + f.dur));
  const at = (since: number): Flake[] => {
    const out: Flake[] = [];
    for (const f of flakes) {
      const p = (since - f.delay) / f.dur;
      if (p <= 0 || p >= 1) continue;
      const dx = f.drift * p + Math.sin(p * 6.28 + f.ph) * f.amp - Math.sin(f.ph) * f.amp;
      out.push({ x: f.x + dx, y: f.y + f.fall * p, r: f.radius, opacity: p < 1 / 6 ? p * 6 : p > 5 / 6 ? (1 - p) * 6 : 1 });
    }
    return out;
  };
  return { at, lasts };
}

/**
 * The night sky's stars: small round ones and a few four-point sparkles,
 * scattered over the cover but clear of the words (boxes in percent). Each
 * twinkles between full and 30% over its own period, picked so it divides the
 * scene's loop.
 */
export function starField(seed: number, keepClear: readonly (readonly [number, number, number, number])[], periods: readonly number[]) {
  const rnd = seeded(seed);
  const r = (a: number, b: number) => a + rnd() * (b - a);
  const stars = Array.from({ length: 64 }, (_, i) => {
    const sparkle = i >= 58;
    let x = 0, y = 0, n = 0;
    do { x = r(1, 99); y = r(2, sparkle ? 70 : 86); } while (n++ < 20 && keepClear.some(k => x > k[0] && x < k[2] && y > k[1] && y < k[3]));
    return { x, y, size: sparkle ? r(7, 11) : r(1.2, 2.8), sparkle, period: periods[Math.floor(rnd() * periods.length)] ?? 4, offset: r(0, 1) };
  });
  return (t: number): Star[] =>
    stars.map(s => {
      const p = phase(t / s.period + s.offset, 1);
      const k = p < 0.5 ? easeInOut(p * 2) : 1 - easeInOut((p - 0.5) * 2);
      return { x: s.x, y: s.y, size: s.size, sparkle: s.sparkle, opacity: mix(1, 0.3, k) };
    });
}

/**
 * The bear's first tap by day: he ducks behind the roof (0.3 s), waits, and
 * springs back up (0.56 s, overshooting), his paws following a moment later.
 */
export const DUCK = 1.5;
const spring = cubicBezier(0.34, 1.56, 0.64, 1);
export function duck(since: number, hide = 190): { bear: Pose; paws: Pose } | null {
  if (since < 0 || since > DUCK) return null;
  const down = since < 0.3 ? cubicBezier(0.42, 0, 1, 1)(since / 0.3) : since < 0.9 ? 1 : 1 - spring(clamp01((since - 0.9) / 0.56));
  const pawsOut = since < 0.9 + 0.26 ? clamp01(since / 0.2) : 1 - clamp01((since - 1.16) / 0.26);
  return { bear: { y: hide * down }, paws: { y: 14 * pawsOut, opacity: 1 - pawsOut } };
}

/** The second tap: he waves, the paw lifting on its forearm and swinging, his head tilting, 1.9 s. */
export const WAVE = 1.9;
export function wave(since: number): { paw: Pose; forearm: number; shadow: Pose; head: Pose } | null {
  if (since < 0 || since > WAVE) return null;
  const p = since / WAVE;
  const up = cubicBezier(0.3, 0, 0.2, 1), down = cubicBezier(0.5, 0, 0.3, 1);
  const lift = keyframes([[0, 0, up], [0.2, 1], [0.74, 1, down], [1, 0]], p);
  const rotate = keyframes([[0, 0, up], [0.2, -16], [0.34, 14], [0.48, -14], [0.62, 12], [0.74, 0, down], [1, 0]], p);
  return {
    paw: { x: 21 * lift, y: -49 * lift, rotate },
    forearm: lift,
    // The paw's shadow stays on the roof and fades while the paw is up.
    shadow: { opacity: 1 - 0.7 * lift },
    head: { rotate: keyframes([[0, 0, cubicBezier(0.4, 0, 0.2, 1)], [0.25, 5], [0.7, 5, cubicBezier(0.45, 0, 0.25, 1)], [1, 0]], p) },
  };
}

/**
 * The third tap: the first snow starts, he looks up with his mouth open, one
 * flake drifts in, and he swallows it and wiggles, 2.6 s.
 */
export const CATCH = 2.6;
export function catchFlake(since: number): { head: Pose; mouth: number; flake: { x: number; y: number; opacity: number } | null } | null {
  if (since < 0 || since > CATCH) return null;
  const p = since / CATCH;
  const head: Pose = {
    y: keyframes([[0, 0, cubicBezier(0.3, 0, 0.2, 1)], [0.2, -6], [0.6, -6], [0.7, 0], [1, 0]], p),
    rotate: keyframes([[0, 0, cubicBezier(0.3, 0, 0.2, 1)], [0.2, -5], [0.6, -5], [0.7, 4], [0.8, -3], [0.9, 1.5], [1, 0]], p),
  };
  const mouth = p < 0.14 ? 0 : p < 0.24 ? mix(0.2, 0.64, (p - 0.14) / 0.1) : p < 0.57 ? 0.64 : p < 0.61 ? mix(0.64, 0.2, (p - 0.57) / 0.04) : p < 0.63 ? 0.2 : 0;
  // The flake drifts from above his head into the open mouth between 20% and 57%.
  const f = (p - 0.2) / 0.37;
  const flake = f > 0 && f < 1 ? { x: 1001 + Math.sin(f * 6) * 6 * (1 - f), y: mix(120, 278, easeInOut(f)), opacity: f > 0.9 ? (1 - f) * 10 : Math.min(1, f * 5) } : null;
  return { head, mouth, flake };
}

/**
 * After dark the bear is asleep, so his three taps are sleepy ones,
 * simplified from the page: a yawn, a slow lean, and a sneeze when a flake
 * lands on his nose.
 */
export const YAWN = 1.4;
export function yawn(since: number): { head: Pose; mouth: number } | null {
  if (since < 0 || since > YAWN) return null;
  const p = since / YAWN;
  return { mouth: keyframes([[0, 0], [0.3, 0.85], [0.7, 0.85], [1, 0]], p), head: { rotate: keyframes([[0, 0], [0.3, -4], [0.7, -4], [1, 0]], p) } };
}

export const LEAN = 1.9;
export function sleepyLean(since: number): Pose | null {
  if (since < 0 || since > LEAN) return null;
  return { rotate: keyframes([[0, 0], [0.25, -9], [0.75, -9], [1, 0]], since / LEAN) };
}

export const SNEEZE = 2.6;
export function sneeze(since: number): { head: Pose; flake: { x: number; y: number; opacity: number } | null } | null {
  if (since < 0 || since > SNEEZE) return null;
  const p = since / SNEEZE;
  const f = (p - 0.1) / 0.45;
  const flake = f > 0 && f < 1.2 ? { x: 1001, y: mix(120, 250, Math.min(1, f)), opacity: f > 1.1 ? (1.2 - f) * 10 : Math.min(1, f * 5) } : null;
  return {
    head: { rotate: keyframes([[0, 0], [0.55, 0], [0.62, -6], [0.7, 8], [0.8, -2], [1, 0]], p), y: keyframes([[0, 0], [0.62, -4], [0.7, 4], [1, 0]], p) },
    flake,
  };
}

/**
 * The sun, tapped: it sets and the cover turns to night, as the page does it.
 * The sun drops behind the mountains (1.5 s), going orange (1.2 s); the sky
 * deepens from 0.15 s (1.6 s); the moon rises from 0.9 s (1.8 s); the bear's
 * eyes close at 1.4 s. The windows come on one by one from 0.9 s, 90 ms apart
 * (`windowLit`). 2.7 s in all.
 */
export const DUSK = 2.7;
/** The moon, tapped: it sets (1.2 s), the sun comes back up from 0.55 s (1.8 s) and the sky lightens from 0.1 s (1.6 s). 2.35 s. */
export const DAWN = 2.35;
const SUN_DAY = '#FFC600', SUN_ORANGE = '#FF9F45';
const setting = cubicBezier(0.5, 0, 0.75, 0.35), rising = cubicBezier(0.2, 0.75, 0.3, 1);

export type Sky = { night: number; sun: { y: number; fill: string }; moon: number; asleep: boolean };

/** The sky `since` the sun was tapped. Before the tap, it's day. */
export function dusk(since: number): Sky {
  if (since < 0) return { night: 0, sun: { y: 0, fill: SUN_DAY }, moon: 0, asleep: false };
  return {
    night: ease(clamp01((since - 0.15) / 1.6)),
    sun: { y: 300 * setting(clamp01(since / 1.5)), fill: mixHex(SUN_DAY, SUN_ORANGE, ease(clamp01(since / 1.2))) },
    moon: rising(clamp01((since - 0.9) / 1.8)),
    asleep: since >= 1.4,
  };
}

/** The sky `since` the moon was tapped. Before the tap, it's night. */
export function dawn(since: number): Sky {
  if (since < 0) return { night: 1, sun: { y: 300, fill: SUN_ORANGE }, moon: 1, asleep: true };
  const up = clamp01((since - 0.55) / 1.8);
  return {
    night: 1 - ease(clamp01((since - 0.1) / 1.6)),
    sun: { y: 300 * (1 - rising(up)), fill: mixHex(SUN_ORANGE, SUN_DAY, ease(clamp01((since - 0.55) / 1.2))) },
    moon: 1 - setting(clamp01(since / 1.2)),
    asleep: since < 0.6,
  };
}

/** How far window `rank` (its place in a shuffled order) has come on at dusk, 0..1. */
export function windowLit(since: number, rank: number): number {
  return lightUp(since, 0.9 + rank * 0.09);
}

/** A fixed shuffle of 0..n-1, for the order the windows come on. */
export function shuffled(seed: number, n: number): number[] {
  const rnd = seeded(seed);
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j] as number, out[i] as number]; }
  return out;
}

export { ease as cssEase, easeInOut, easeOut };

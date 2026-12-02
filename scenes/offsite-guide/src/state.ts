import { clamp01, cubicBezier, mix } from '@portfolio/demo-engine';
import { balloonSway, blinkAt, cloudDrift, flame, starField, wingsRest, type CoverArtProps } from '@portfolio/ui-offsite';
import { motionTokens } from '@portfolio/tokens';
import { SCROLL, script } from './script.ts';

const standard = cubicBezier(...motionTokens.easing.standard.value);
const since = (id: string, t: number) => t - script.time(id);
const L = script.duration;

/** The page's scroll: down to Tuesday under the pills, on to the Now row, then back to the top. */
export function scrollAt(t: number): number {
  const a = standard(clamp01(since('toTuesday', t) / 1.0));
  const b = standard(clamp01(since('toNow', t) / 0.9));
  const c = standard(clamp01(since('toTop', t) / 1.2));
  return mix(mix(mix(0, SCROLL.tuesday, a), SCROLL.now, b), 0, c);
}

/** The night sky on the phone's cover, clear of the words and the day cards; twinkles divide the loop. */
const stars = starField(5, [[0, 8, 72, 30], [0, 26, 100, 64]], [L / 6, L / 8, L / 10]);

/** The cover's art at time t: its idle life only, by day or by night. */
export function artAt(t: number, night: boolean): CoverArtProps & { stars?: ReturnType<typeof stars> } {
  const poses: CoverArtProps['poses'] = {};
  poses.balloon = balloonSway(t, L / 3);
  poses.clouds = cloudDrift(t, L, 24);
  poses['butterfly-wings'] = wingsRest(t, L / 3);
  return {
    night,
    poses,
    flame: flame(-1),
    blink: night ? 0 : Math.max(blinkAt(t - 2.4), blinkAt(t - 7.2)),
    stationLit: night,
    stars: night ? stars(t) : undefined,
  };
}

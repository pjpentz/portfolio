import {
  balloonLift, balloonSway, blinkAt, bounce, butterflyFlight, chime, cloudDrift, flame, headTilt, lightUp, skyline, snowfall, starField,
  easeInOut, trainSwap, wingsRest, type CoverArtProps, type Pose,
} from '@portfolio/ui-offsite';
import { BLINKS, CLOCK_BUILDING, DEPTH, DRIFT, LIGHTS_BUILDINGS, LIGHTS_STAGGER, LOOP, PARALLAX, SNOW_SECONDS, SWAY, WINGS, script } from './script.ts';

const since = (id: string, t: number) => t - script.time(id);

/** The snow from a cloud, as the page lets it fall: about 50 flakes starting over 1 s. */
const snow = snowfall(7, 50, 1.0, 1.3);

/**
 * The night sky. The words and day cards keep their space clear (boxes in
 * percent of the cover, as laid out at 800 px, where the header is a 640 px column), as the page scatters its
 * stars around them, with room to spare past the title and the hotel line.
 */
const stars = starField(11, [[8, 4, 68, 30], [8, 27, 92, 49]], [2, 3, 4, 6, 8]);

/** The windows of each building whose lights switch, in the skyline's window order. */
const switching = LIGHTS_BUILDINGS.map(b => (skyline.buildings[b]?.parts ?? []).flatMap(p => ('window' in p ? [p.window] : [])));
if (snow.lasts > SNOW_SECONDS) throw new Error(`The snow lasts ${snow.lasts.toFixed(2)} s, longer than its ${SNOW_SECONDS} s span`);

/** The cover at time t, by day (light mode) or by night (dark mode). */
export function coverAt(t: number, night: boolean): CoverArtProps & { stars?: ReturnType<typeof stars> } {
  const poses: CoverArtProps['poses'] = {};

  // Idle life, all the time.
  const sway = balloonSway(t, SWAY);
  poses.balloon = { ...sway, y: (sway.y ?? 0) + balloonLift(since('balloon', t)) };
  poses.clouds = cloudDrift(t, DRIFT, 24);
  const flight = butterflyFlight(since('train', t));
  poses.butterfly = flight?.body ?? {};
  poses['butterfly-wings'] = flight?.wings ?? wingsRest(t, WINGS);
  poses.train = { x: trainSwap(since('train', t)) };

  // The bear is asleep after dark: no blinks, no tilt.
  if (!night) poses['bear-head'] = headTilt(since('tilt', t));
  const blink = night ? 0 : Math.max(...BLINKS.map(b => blinkAt(t - b)), blinkAt(since('tilt', t) - 0.9), blinkAt(since('tilt', t) - 1.16));

  // The clock tower rings.
  const ring = chime(since('chime', t));
  const buildings: Record<number, Pose> = { [CLOCK_BUILDING]: ring.rock };

  // A building's lights switch, then switch back. By day they come up one window
  // after another and go off at once; after dark, when every window is lit,
  // they go off at once and come back up.
  const windows: boolean[] = [];
  const glow: number[] = [];
  skyline.windows.forEach((w, i) => {
    const base = night ? true : w.day === '#FFC600';
    windows[i] = base;
    glow[i] = base ? 1 : 0;
  });
  LIGHTS_BUILDINGS.forEach((b, n) => {
    const on = since('lights', t) - n * LIGHTS_STAGGER, back = since('lightsBack', t) - n * LIGHTS_STAGGER;
    if (on >= 0 && on < 0.46) buildings[b] = { ...buildings[b], ...bounce(on) };
    if (back >= 0 && back < 0.46) buildings[b] = { ...buildings[b], ...bounce(back) };
    (switching[n] ?? []).forEach((w, i) => {
      if (on < 0 || back >= (night ? 0.04 + i * 0.11 + 0.45 : 0)) return;
      if (night) {
        // Off at once on the tap, then back up one by one at the end.
        if (back < 0) { windows[w] = false; glow[w] = 0; } else { const k = lightUp(back, 0.04 + i * 0.11); windows[w] = k > 0; glow[w] = k; }
      } else {
        const k = lightUp(on, 0.04 + i * 0.11);
        windows[w] = k > 0; glow[w] = k;
      }
    });
  });

  // The slow drift in place of the pointer: every layer by its depth.
  const p = (t % LOOP) / LOOP;
  const drift = PARALLAX * (p < 0.5 ? easeInOut(p * 2) * 2 - 1 : 1 - easeInOut((p - 0.5) * 2) * 2);
  for (const [id, d] of Object.entries(DEPTH) as [keyof typeof DEPTH, number][]) {
    const pose = poses[id] ?? {};
    poses[id] = { ...pose, x: (pose.x ?? 0) + drift * d };
  }

  const fall = since('snow', t);
  return {
    night,
    poses,
    buildings,
    windows,
    windowGlow: glow,
    stationLit: night,
    rings: ring.rings,
    // Heavier than the page's 2 px, so the rings still read on a phone's card.
    ringWidth: 4,
    flakes: fall >= 0 && fall < snow.lasts ? snow.at(fall) : undefined,
    flame: flame(since('balloon', t)),
    blink,
    stars: night ? stars(t % LOOP) : undefined,
  };
}

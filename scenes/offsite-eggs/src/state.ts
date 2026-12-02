import { clamp01 } from '@portfolio/demo-engine';
import {
  balloonLift, balloonSway, blinkAt, bounce, butterflyFlight, catchFlake, chime, cloudDrift, dawn, duck, dusk, flame, lightUp, shuffled,
  skyline, sleepyLean, sneeze, snowfall, starField, trainSwap, wave, windowLit, wingsRest, yawn,
  type CoverArtProps, type Pose, type Sky,
} from '@portfolio/ui-offsite';
import { BLINKS, CLOCK_BUILDING, LIGHTS_BUILDING, script } from './script.ts';

const since = (id: string, t: number) => t - script.time(id);
const L = script.duration;

/** The first snow, as the bear's third tap brings it: about 40 flakes starting over 0.4 s. */
const snow = snowfall(3, 40, 0.4, 1.2);

/** The night sky, clear of the words and the day cards (percent of the cover at 800 px); twinkles divide the loop. */
const stars = starField(11, [[8, 4, 68, 30], [8, 27, 92, 49]], [L / 6, L / 8, L / 10]);

/** The windows of the building whose lights switch, in the skyline's window order. */
const switching = (skyline.buildings[LIGHTS_BUILDING]?.parts ?? []).flatMap(p => ('window' in p ? [p.window] : []));
/** The order the windows come on at dusk. */
const order = shuffled(5, skyline.windows.length);
const rankOf = (w: number) => order.indexOf(w);
/** A window's daytime state. */
const dayLit = (w: number) => skyline.windows[w]?.day === '#FFC600';

export type Art = CoverArtProps & { stars?: ReturnType<typeof stars> };

/**
 * The cover at time t: one copy by day and one by night, the night copy laid
 * over the day one at `night` opacity while the sky turns. Both share every
 * pose, the sun and the moon, so only the colors cross. `startNight` is dark
 * mode, where the cover opens at night and the first tap on the sky brings
 * the morning.
 */
export function eggsAt(t: number, startNight: boolean): { day: Art; night: Art; sky: Sky } {
  const f1 = since('flip1.end', t), f2 = since('flip2.end', t);
  // The sky: the first flip turns it, the second turns it back.
  const sky: Sky = startNight
    ? (f2 >= 0 ? dusk(f2) : dawn(f1))
    : (f2 >= 0 ? dawn(f2) : dusk(f1));
  const poses: CoverArtProps['poses'] = {};

  // Idle life, all the time.
  const sway = balloonSway(t, L / 4);
  poses.balloon = { ...sway, y: (sway.y ?? 0) + balloonLift(since('balloon.end', t)) };
  poses.clouds = cloudDrift(t, L, 24);
  const flight = butterflyFlight(since('train.end', t));
  poses.butterfly = flight?.body ?? {};
  poses['butterfly-wings'] = flight?.wings ?? wingsRest(t, L / 4);
  poses.train = { x: trainSwap(since('train.end', t)) };

  // The bear's three taps: by day he ducks, waves and catches a flake; asleep, he yawns, leans and sneezes.
  const t1 = since('tap1.end', t), t2 = since('tap2.end', t), t3 = since('tap3.end', t);
  let mouth = 0, forearm = 0;
  let caught: CoverArtProps['caught'] = null;
  if (!startNight) {
    const d = duck(t1);
    if (d) { poses.bear = d.bear; poses['bear-paws'] = d.paws; }
    const w = wave(t2);
    if (w) { poses['bear-paw-right'] = w.paw; poses['bear-paw-shadow'] = w.shadow; forearm = w.forearm; poses['bear-head'] = w.head; }
    const c = catchFlake(t3);
    if (c) { poses['bear-head'] = c.head; mouth = c.mouth; caught = c.flake; }
  } else {
    const y = yawn(t1);
    if (y) { mouth = y.mouth; poses['bear-head'] = y.head; }
    const l = sleepyLean(t2);
    if (l) poses['bear-head'] = l;
    const s = sneeze(t3);
    if (s) { poses['bear-head'] = s.head; caught = s.flake; }
  }
  const blink = sky.asleep ? 0 : Math.max(...BLINKS.map(b => blinkAt(t - b)));

  // A building's lights, then the clock tower.
  const lights = since('lights.end', t);
  const ring = chime(since('chime.end', t));
  const buildings: Record<number, Pose> = { [CLOCK_BUILDING]: ring.rock, [LIGHTS_BUILDING]: bounce(lights) };

  // Windows. By day the tapped building's lights come up one after another and
  // stay on until the sky turns; after dark they go off at once and stay off
  // until morning. At dusk every window comes on, one by one.
  const dayWindows: boolean[] = [], dayGlow: number[] = [];
  const nightWindows: boolean[] = [], nightGlow: number[] = [];
  const dusking = startNight ? f2 : f1;
  skyline.windows.forEach((_, w) => {
    const tapped = switching.indexOf(w);
    let d = dayLit(w) ? 1 : 0;
    // By day, the tap's lights hold until the night copy has covered them (the sky is fully night 1.75 s into dusk).
    if (!startNight && tapped >= 0 && lights >= 0 && f1 < 2) d = Math.max(d, lightUp(lights, 0.04 + tapped * 0.11));
    dayWindows[w] = d > 0; dayGlow[w] = d;

    let n: number;
    if (dusking >= 0) {
      // Dusk: from the day state, every window comes on in turn.
      const from = !startNight && tapped >= 0 && lights >= 0 ? 1 : dayLit(w) ? 1 : 0;
      n = Math.max(from, windowLit(dusking, rankOf(w)));
    } else {
      // The night the cover opened with: all lit, the tapped building's off after its tap.
      n = tapped >= 0 && lights >= 0 ? 0 : 1;
    }
    nightWindows[w] = n > 0; nightGlow[w] = n;
  });

  const fall = t3;
  const flakes = fall >= 0 && fall < snow.lasts ? snow.at(fall) : undefined;
  const shared = {
    poses, buildings, rings: ring.rings, ringWidth: 3, flakes, flame: flame(since('balloon.end', t)),
    mouth, caught, forearm, sun: sky.sun, moon: sky.moon,
  };
  // The stars come out one after another as the sky deepens.
  const starsNow = stars(t).map((s, i) => ({ ...s, opacity: s.opacity * clamp01((sky.night - (i % 16) / 32) * 2) }));
  return {
    sky,
    day: { ...shared, night: false, windows: dayWindows, windowGlow: dayGlow, stationLit: false, blink },
    night: { ...shared, night: true, targets: false, windows: nightWindows, windowGlow: nightGlow, stationLit: true, blink: 0, stars: starsNow },
  };
}

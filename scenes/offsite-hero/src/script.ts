import { timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { CHIME, FLIGHT } from '@portfolio/ui-offsite';

/** How long the snow takes to fall and melt: taps over 1 s, each flake about 3.2 to 4.2 s (see state.ts). */
export const SNOW_SECONDS = 5.2;

// World units are real UI pixels. The world is the demo card at its 896 × 672
// design size, with the itinerary's cover floating in it as a page at 640 px,
// the width the itinerary lays out its cover at on a small laptop window.
export const WORLD = { width: 896, height: 672 };
export const CENTER: Point = { x: WORLD.width / 2, y: WORLD.height / 2 };

/** The cover's width, and its height at that width (measured in the studio). */
export const COVER_WIDTH = 800;
export const COVER_HEIGHT = 641;
/** Extra ground under the art, so the train and the glass building stand on it rather than on the page's edge. */
export const GROUND_EXTRA = 12;
export const COVER: Rect = { x: (WORLD.width - COVER_WIDTH) / 2, y: (WORLD.height - COVER_HEIGHT - GROUND_EXTRA) / 2, width: COVER_WIDTH, height: COVER_HEIGHT + GROUND_EXTRA };

/** The loop's length. Every idle motion's period divides it, so the seam is invisible. */
export const LOOP = 24;
/** Idle periods: the balloon's sway and the wings' rest (the page's 7 and 7.5 s, rounded to divide the loop). */
export const SWAY = 8;
export const WINGS = 8;
/** The clouds' drift: once there and back per loop. */
export const DRIFT = 24;

/**
 * Depth for the slow drift that stands in for the page's pointer parallax:
 * the page's own depths (its "d"), nearest layers moving most, up to
 * PARALLAX px. One sway across and back per loop.
 */
export const PARALLAX = 8;
export const DEPTH = {
  sun: 0.15, clouds: 0.25, balloon: 0.45, 'mtn-back': 0.12, 'mtn-front': 0.3, skyline: 0.55, station: 0.9, convention: 0.8,
  trees: 1, 'trees-front': 1.05, train: 0.9, butterfly: 0.9, 'bear-clip': 0.8, 'bear-paws': 0.8,
} as const;

/**
 * Directed, with no recording: the cover comes alive by itself (Patrick,
 * November 25, 2026). One of the page's own moments at a time, with idle life
 * between: the balloon lifts, the train swaps as the butterfly hops off and
 * back on, the clock tower rings, a building's lights switch, and the first
 * snow falls. No cursor, no camera moves. The bear's taps are saved for the
 * trip-guide highlight.
 */
export const script = timeline()
  .wait(1.4)
  .span('balloon', 4.2)
  .wait(0.6)
  .span('train', FLIGHT)
  .wait(0.6)
  .span('chime', CHIME)
  .wait(0.2)
  .span('lights', 1.0)
  .wait(0.4)
  .span('snow', SNOW_SECONDS)
  .wait(0.2)
  .span('tilt', 2.8)
  .wait(0.2)
  .span('lightsBack', 0.8)
  .wait(LOOP - 1.4 - 4.2 - 0.6 - FLIGHT - 0.6 - CHIME - 0.2 - 1.0 - 0.4 - SNOW_SECONDS - 0.2 - 2.8 - 0.2 - 0.8)
  .build();

/** Blinks through the loop (the page blinks about every 4.2 s), plus the double blink partway into the head tilt. */
export const BLINKS: readonly number[] = [3.2, 7.6, 11.8, 16.4];

/** The still at rest, and where a visitor's first play begins: everything in place, just before the balloon lifts. */
export const REST_TIME = 1.0;
export const REST_WINDOWS: readonly (readonly [number, number])[] = [[0, script.time('balloon')], [script.time('lightsBack.end'), script.duration]];

/** The buildings whose lights switch, tapped one after the other: the two with three windows each. */
export const LIGHTS_BUILDINGS = [1, 2] as const;
/** The second building's tap follows the first by this much. */
export const LIGHTS_STAGGER = 0.4;
/** The clock tower, by its place in the skyline. */
export const CLOCK_BUILDING = 5;

export const shots: Shots = {
  // More card around the page, so it sits smaller and calmer (Patrick, November 30): at 896 the page shows at about 82%.
  cover: { rect: { x: COVER.x - 72, y: COVER.y - 64, width: COVER.width + 144, height: COVER.height + 128 } },
};

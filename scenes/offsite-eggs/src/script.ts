import { cursorShown, timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { CATCH, DAWN, DUCK, DUSK, FLIGHT, WAVE } from '@portfolio/ui-offsite';

// World units are real UI pixels. The world is the demo card at its 896 × 672
// design size, with the itinerary's cover in it as a page at 800 px, as on the
// trip guide's lead.
export const WORLD = { width: 896, height: 672 };

/** The cover's width, and its height at that width (measured in the studio). */
export const COVER_WIDTH = 800;
export const COVER_HEIGHT = 641;
/** Extra ground under the art, so the train and the glass building stand on it rather than on the page's edge. */
export const GROUND_EXTRA = 12;
export const COVER: Rect = { x: (WORLD.width - COVER_WIDTH) / 2, y: (WORLD.height - COVER_HEIGHT - GROUND_EXTRA) / 2, width: COVER_WIDTH, height: COVER_HEIGHT + GROUND_EXTRA };
export const CENTER: Point = { x: WORLD.width / 2, y: WORLD.height / 2 };

/** The building whose lights switch (the white one, where lit windows show by day), and the clock tower, by their place in the skyline. */
export const LIGHTS_BUILDING = 2;
export const CLOCK_BUILDING = 5;

/**
 * Directed from the itinerary's own Easter eggs, with no recording (Patrick,
 * November 30, 2026: "we can do a little more clicking through for all the
 * Easter eggs", with after dark among them). The hand taps one at a time:
 * the balloon lifts, the train swaps as the butterfly hops off and back on, a
 * building's lights switch, the clock tower rings, then, close on the bear,
 * three taps: he ducks, waves, and catches the first snow. Back out, the sun
 * is tapped and sets, and the cover turns to night; a tap on the moon brings
 * the morning. In dark mode the cover opens at night, as the page does: the
 * bear's taps are sleepy ones, and the sky goes the other way.
 */
export const script = timeline()
  .wait(0.6)
  .move('balloon', { duration: 0.8, anchor: { x: 0.5, y: 0.35 } })
  .wait(0.2)
  .click('balloon', { id: 'balloon' })
  .wait(2.0)
  .move('train', { duration: 0.8, anchor: { x: 0.4, y: 0.5 } })
  .wait(0.2)
  .click('train', { id: 'train' })
  .wait(FLIGHT - 0.9)
  .move(`bldg${LIGHTS_BUILDING}`, { duration: 0.7, anchor: { x: 0.5, y: 0.45 } })
  .wait(0.2)
  .click(`bldg${LIGHTS_BUILDING}`, { id: 'lights' })
  .wait(0.9)
  // Low on the tower, so the hand leaves the rings around its face in view.
  .move(`bldg${CLOCK_BUILDING}`, { duration: 0.6, anchor: { x: 0.5, y: 0.6 } })
  .wait(0.2)
  .click(`bldg${CLOCK_BUILDING}`, { id: 'chime' })
  .wait(1.5)
  .camera('bear', { id: 'toBear', duration: 1.2 })
  .move('bear', { at: 'toBear.end-0.4', duration: 0.6, anchor: { x: 0.66, y: 0.8 } })
  .wait(0.5)
  .click('bear', { id: 'tap1' })
  .wait(DUCK + 0.15)
  .click('bear', { id: 'tap2' })
  .wait(WAVE + 0.15)
  .click('bear', { id: 'tap3' })
  .wait(CATCH + 0.5)
  .camera('cover', { id: 'back', duration: 1.4 })
  .move('sun', { at: 'back.end-0.2', duration: 0.8, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.8)
  .click('sun', { id: 'flip1' })
  .wait(Math.max(DUSK, DAWN) + 2.0)
  // The same place again: the moon has risen where the sun was.
  .click('sun', { id: 'flip2' })
  .wait(Math.max(DUSK, DAWN) + 1.0)
  .build();

/** The hand is on the mouse for the taps; hidden while the camera moves in and out. */
export const CURSOR = [
  [0.2, script.time('toBear') + 0.1],
  [script.time('toBear.end') - 0.4, script.time('tap3.end') + 0.4],
  [script.time('back.end') - 0.2, script.duration - 0.6],
] as const;
export const cursorOpacity = (t: number) => cursorShown(CURSOR, t);

/** The still at rest, and where a visitor's first play begins. */
export const REST_TIME = 0.3;

/** Blinks by day, through the loop. */
export const BLINKS: readonly number[] = [2.6, 9.4, 14.2];

/** The bear in the cover: he sits on the roof at the art's right (measured). Exactly 4:3. */
export const BEAR: Rect = { x: 512, y: 372, width: 336, height: 252 };

export const shots: Shots = {
  // More card around the page, so it sits smaller, as on the trip guide's hero (Patrick, November 30).
  cover: { rect: { x: COVER.x - 72, y: COVER.y - 64, width: COVER.width + 144, height: COVER.height + 128 } },
  bear: { rect: BEAR, scale: 2.6 },
};

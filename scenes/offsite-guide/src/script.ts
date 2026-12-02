import { cursorShown, timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: the itinerary on a phone, 390 px wide, the
// width Patrick's team opened it at. The phone sits in the middle of the card.
export const WORLD = { width: 896, height: 900 };
export const SCREEN: Rect = { x: (896 - 390) / 2, y: 50, width: 390, height: 800 };
export const BEZEL = 12;
/** The cover's height at 390 px (measured in the studio), where the section pills start. */
export const COVER_HEIGHT = 542;
export const NAV_HEIGHT = 53;
/** The status bar: the page starts under it, with the cover's color behind it. */
export const STATUS = 47;

/** Scroll positions, in px: Tuesday's section under the pills, then down to the schedule's Now row. */
/** Tuesday's heading lands 48 px under the stuck pills, as the page's jump does; the Now row lands inside the page shot. */
export const SCROLL = { tuesday: 1024, now: 1574 } as const;

/**
 * Directed from the itinerary itself (Patrick's plan, November 25, 2026): the
 * guide in use on a phone. Tap Tue in the day cards and the page scrolls to
 * Tuesday, past the WeWork card's directions to the schedule, where 2:15 pm
 * is tagged Now, then back up to the cover. Since November 30 it's the lead
 * of the Offsite trip guide's Archive page, and the bear's taps live in the
 * Easter eggs video below it, so this one ends on the cover.
 */
export const script = timeline()
  .wait(0.5)
  .move('day1', { duration: 0.65, anchor: { x: 0.45, y: 0.5 } })
  .wait(0.15)
  .click('day1', { id: 'tapTue' })
  .span('toTuesday', 1.0, { at: 'tapTue.end+0.05' })
  // Close enough to read the directions and the schedule on a phone, once the scroll has landed.
  .camera('page', { id: 'toPage', at: 'toTuesday.end+0.1', duration: 1.0 })
  .span('toNow', 0.9, { at: 'toPage.end+2.0' })
  .span('toTop', 1.2, { at: 'toNow.end+1.7' })
  .label('return', 'toTop.end+0.1')
  .camera('phone', { at: 'return', duration: 1.6 })
  .move('rest', { at: 'return', duration: 0.9 })
  // A moment on the cover before the next tap.
  .span('hold', 1.2, { at: 'return+1.6' })
  .build();

/** The hand is on the mouse for the tap on Tue only. */
export const CURSOR = [[0.3, script.time('tapTue.end') + 0.4]] as const;
export const cursorOpacity = (t: number) => cursorShown(CURSOR, t);
export const REST_TIME = 0.2;

/** The page under the pills, as a phone shows it: the directions, then the schedule. */
// From just above the pills, so they have room above them, down past the directions (Patrick, November 25).
export const PAGE: Rect = { x: SCREEN.x + SCREEN.width / 2 - 260, y: SCREEN.y + 12, width: 520, height: 390 };

export const shots: Shots = {
  page: { rect: PAGE, scale: 1.5 },
  // The top of the phone, letting the rest run off the card, so everything reads about 1.3 times larger.
  phone: { rect: { x: (WORLD.width - 800) / 2, y: SCREEN.y - BEZEL - 28, width: 800, height: 600 } },
};

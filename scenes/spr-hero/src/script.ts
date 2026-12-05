import { timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { EVENT_WIDTH, eventX, RISE_SECONDS, STEP_SECONDS, WEEKS } from '@portfolio/ui-simplepractice-redesign/hero';

// World units are real UI pixels: both calendars at 1440 × 900 in a plain
// window, as in the other SimplePractice videos. The app carries its own frame.
export const WORLD = { width: 1536, height: 996 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 900 };
export const APP = { x: WINDOW.x, y: WINDOW.y, width: 1440, height: 900 };

/** The slider's handle rides at the page's middle. */
export const HANDLE_Y = APP.y + 450;
/** Nobody drives the slider, so the cursor stays hidden; it starts in the middle. */
export const CENTER: Point = { x: APP.x + APP.width / 2, y: HANDLE_Y };

/** The old calendar holds before each reveal. */
const BEFORE = 0.6;
/** The line sweeps from the left edge to the right, uncovering the redesign nav first. */
export const REVEAL = 1.2;
/** The new week holds once the line has landed. */
const AFTER = 2;
/** The line sweeps back and the old calendar covers the new one again. */
const RESTORE = 0.9;
/** How far past a tile's left edge the line gets before the tile sets out, so it rises in view. */
const LEAD = EVENT_WIDTH / 2;
/** How far past a block's left edge the line gets before the block sets out. */
const NEAR = 24;
/** AppShell's second tier starts after the 80px rail, and the page after the 216px tier. */
const SIDEBAR_X = 80;
const PAGE_X = 296;
/** When the line passes x, in seconds into the reveal. The inverse of smooth(). */
const passes = (x: number) => REVEAL * (0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, x / APP.width)) / 3));

/**
 * When the second tier's title and rows, and the calendar's toolbar, headings
 * and grid, set out, in seconds into a reveal. Each rises in with the
 * redesign's own page arrival (motion.css) once the line has passed its left
 * edge, so the new design assembles behind the line.
 */
export const SIDEBAR_AT = passes(SIDEBAR_X + NEAR);
export const PAGE_AT = passes(PAGE_X + NEAR);

/**
 * When each of a week's tiles sets out, in seconds into its reveal, by event
 * id. A tile sets out once the line is halfway across it, and the tiles down
 * one day follow each other at the page arrival's step.
 */
export const SCHEDULE: readonly Readonly<Record<string, number>>[] = WEEKS.map(week => {
  const below = new Map<number, number>();
  const sorted = [...week.events].sort((a, b) => a.day - b.day || a.hour - b.hour);
  return Object.fromEntries(sorted.map(event => {
    const n = below.get(event.day) ?? 0;
    below.set(event.day, n + 1);
    return [event.id, passes(eventX(event.day) + LEAD) + n * STEP_SECONDS];
  }));
});

/**
 * Patrick's real calendar from April 2026, then the redesign, twice. Each
 * pass the compare line sweeps right on its own, and the redesign assembles
 * behind it: the second tier's rows, then the calendar's toolbar and grid,
 * then the week's appointments, day by day. The week holds, then the line
 * sweeps back. While the old calendar covers the new one, the next week takes
 * its place, so the second reveal shows a different week. The camera holds
 * the whole window throughout. No cursor. The loop's seam is the old calendar,
 * between the last pass and the first.
 */
function build() {
  let t = timeline();
  SCHEDULE.forEach((starts, i) => {
    const landed = Math.max(...Object.values(starts)) + RISE_SECONDS;
    t = t
      .wait(BEFORE)
      .span(`reveal${i}`, REVEAL)
      .span(`arrive${i}`, landed, { at: `reveal${i}` })
      .wait(AFTER)
      .span(`restore${i}`, RESTORE);
  });
  return t.build();
}

export const script = build();

/**
 * The still at rest, and the reduced-motion pose: the redesign's first week
 * with every tile in, late in its hold. The hold doesn't move, so the frame is
 * the same as when the line lands, but a hover from here sees the handle pick
 * up and the line set off within about half a second, once the card's lift
 * has settled. Then the old calendar comes back and the next week arrives.
 */
export const REST_TIME = script.time('restore0') - 0.5;

/**
 * The slider shows only while it works. It's hidden through each week's hold,
 * so the still is the redesign alone. It grows in from FROM over IN, finishing
 * LEAD before the line sets off back, so it's the first thing to move after a
 * hover. It stays through the old calendar and the next reveal, and fades out
 * over OUT, AFTER that reveal lands. The last pass's window runs on across the
 * loop's seam into the first reveal.
 */
export const SLIDER = { FROM: 0.6, IN: 0.3, LEAD: 0.15, AFTER: 0.1, OUT: 0.25 } as const;

/** When the slider is fully shown each pass, from before the return to after the next reveal, past the loop's end for the last pass. */
export const SLIDER_SHOWN: readonly (readonly [number, number])[] = SCHEDULE.map((_, i) => {
  const next = (i + 1) % SCHEDULE.length;
  const wrap = next === 0 ? script.duration : 0;
  return [script.time(`restore${i}`) - SLIDER.LEAD, script.time(`reveal${next}.end`) + wrap + SLIDER.AFTER] as const;
});

/**
 * Stretches a paused card may rest on: each week once every tile has landed
 * and the slider has faded out, until the slider starts growing back in. So a
 * card never stops with the slider showing.
 */
export const REST_WINDOWS: readonly (readonly [number, number])[] = SCHEDULE.map((_, i) => {
  const previous = SLIDER_SHOWN[(i + SCHEDULE.length - 1) % SCHEDULE.length]?.[1] ?? 0;
  const hidden = (i === 0 ? previous - script.duration : previous) + SLIDER.OUT;
  const shows = (SLIDER_SHOWN[i]?.[0] ?? 0) - SLIDER.IN;
  return [Math.max(hidden, script.time(`arrive${i}.end`)), shows] as const;
});
const [stillFrom, stillTo] = REST_WINDOWS[0] ?? [0, 0];
if (REST_TIME < stillFrom || REST_TIME > stillTo) throw new Error('The redesign hero\'s still must sit in its first week\'s rest, with every tile in and the slider hidden');

/** The window. */
const WHOLE: Rect = { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height };

export const shots: Shots = {
  // The whole window, so both layouts compare in full.
  wide: { rect: WHOLE, pad: 32 },
};

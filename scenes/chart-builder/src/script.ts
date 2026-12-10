import { timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: the builder's report page in a 928 × 696
// window, without the browser around it. Its modals size to the window as the
// tool's do: Configure data at 90% by 85%, Configure Chart 576 px wide and at
// most 80% tall, both centred.
export const WINDOW: Rect = { x: 72, y: 54, width: 928, height: 696 };
export const WORLD = { width: WINDOW.x * 2 + WINDOW.width, height: WINDOW.y * 2 + WINDOW.height };
export const WIZARD: Rect = { x: 47, y: 52, width: 835, height: 592 };
export const DIALOG: Rect = { x: 176, y: 70, width: 576, height: 557 };
/** The page's content: the window less its 24 px padding. */
export const CONTENT = WINDOW.width - 48;
/** The chart inside its card's padding and border. */
export const CHART_WIDTH = CONTENT - 48 - 2;
/** The chart card, in world pixels: under the edit bar, the page's padding and the report's name. */
export const CARD: Rect = { x: WINDOW.x + 24, y: WINDOW.y + 42 + 24 + 36 + 24, width: CONTENT, height: 392 };
/** Where the hand rests at the start and end of the loop: in the wizard, right of its heading. */
export const REST: Point = { x: WINDOW.x + 560, y: WINDOW.y + 200 };

/**
 * Directed from the tool's code, with no recording (Patrick, December 10,
 * 2026): paste one header row and one data row, generate the views, and the
 * report draws its chart. Then Configure Chart turns the bars into a line.
 */
export const script = timeline()
  .wait(0.45)
  .move('csv', { id: 'toCsv', duration: 0.65, anchor: { x: 0.35, y: 0.3 } })
  .wait(0.15)
  .click('csv', { id: 'focus' })
  .wait(0.4)
  // ⌘V: the row lands at once, and the pointer hides while the hand is on the keys.
  .key('paste', { id: 'paste' })
  .wait(0.85)
  .move('continue', { id: 'toContinue', duration: 0.7 })
  .wait(0.15)
  .click('continue', { id: 'next' })
  // Editorial: Continue skips the column and time range steps to the review.
  .wait(0.65)
  .move('generate', { duration: 0.35 })
  .wait(0.12)
  .click('generate', { id: 'generate' })
  // The wizard closes at once and the chart draws in under a still cursor, then rests: it's the payoff.
  .wait(1.1)
  .move('configure', { id: 'toConfigure', duration: 0.8 })
  // A beat longer than the other clicks: the dialog covers the button, so its hover ends with the press.
  .wait(0.2)
  .click('configure', { id: 'configure' })
  .wait(0.45)
  .move('type-line', { duration: 0.55 })
  .wait(0.12)
  .click('type-line', { id: 'pickLine' })
  .wait(0.35)
  .move('apply', { duration: 0.6 })
  .wait(0.12)
  .click('apply', { id: 'apply' })
  // The line draws for 1.5 s, then holds with the hand off the mouse.
  .span('hold', 2.3)
  // Cancel throws the unsaved view away, as the tool's does, and the report is empty again.
  .move('cancel', { id: 'toCancel', duration: 0.6 })
  .wait(0.15)
  .click('cancel', { id: 'cancel' })
  .wait(0.25)
  // Back to the start: the wizard opens again over the empty report.
  .span('reopen', 0.3)
  .move('rest', { at: 'reopen.end', duration: 0.3 })
  .span('settle', 0.3)
  .build();

/** The cursor shows while the hand is on the mouse: out for the paste, off while the line draws, gone after Cancel. */
export const CURSOR_WINDOWS = [
  [script.time('toCsv'), script.time('paste'), 'key'],
  [script.time('toContinue'), script.time('apply.end')],
  [script.time('toCancel'), script.time('cancel.end')],
] as const;

export const shots: Shots = {
  // The whole world: the window with room around it, about 84% on the 896 card.
  window: { rect: { x: 0, y: 0, width: WORLD.width, height: WORLD.height } },
};

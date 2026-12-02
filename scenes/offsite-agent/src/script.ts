import { cursorShown, timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { FINDINGS, HEADLINE, NEXT } from './data.ts';

/** The answer as it streams: the headline, then each finding, one after another. */
export const ANSWER_PARTS = [HEADLINE, ...FINDINGS.map(f => f.text)];
export const ANSWER_TEXT = ANSWER_PARTS.join('');

// World units are real UI pixels: the demo card at its 896 × 672 design size.
// The Claude desktop app's window fills most of it, at true size.
export const WORLD = { width: 896, height: 672 };

export const WINDOW: Rect = { x: 40, y: 28, width: 816, height: 616 };
export const SIDEBAR = 196;
/** The transcript column inside the main pane. */
export const COLUMN = { x: WINDOW.x + SIDEBAR + 34, width: 552 };
export const HEADER = 44;
export const COMPOSER = { height: 64, bottom: 16 };

/** The folder the records gather into, before the app opens it. */
export const FOLDER_AT: Point = { x: WORLD.width / 2, y: 300 };
/** Where each record waits before it flies in: a loose ring around the folder. */
export const RECORDS_AT: readonly Point[] = [
  { x: 448 - 260, y: 170 }, { x: 448 + 260, y: 170 }, { x: 448 - 300, y: 380 }, { x: 448 + 300, y: 380 }, { x: 448, y: 540 },
];

/** Where the hidden cursor rests between loops: below the composer, clear of every control. */
export const REST: Point = { x: 720, y: 652 };

/** The answer block, from the headline to the chart, for the close shot. Measured in the studio. */
// 4:3, so the close shot shows the answer and the whole composer, and none of the sidebar.
export const ANSWER: Rect = { x: COLUMN.x - 18, y: 186, width: 589, height: 442 };

/**
 * Directed, with no recording (Patrick's plan, November 25, 2026): a
 * practice's records gather into one folder, the folder opens as a project in
 * the Claude desktop app's Code tab, and the owner pastes the opening line
 * from the persona card. The agent names what it reads, then answers with what
 * the records show, their sources and a chart, kept apart from what it would
 * do. Three camera moves: wide, close on the answer, back to wide.
 */
export const script = timeline()
  .wait(0.6)
  .span('gather', 1.6)
  .wait(0.3)
  .span('open', 0.6)
  .wait(0.15)
  .move('composer', { duration: 0.7, anchor: { x: 0.42, y: 0.4 } })
  .wait(0.15)
  .click('composer', { id: 'focus' })
  .wait(0.3)
  .key('⌘V', { id: 'paste' })
  .wait(0.55)
  .move('send', { duration: 0.45 })
  .wait(0.15)
  .click('send', { id: 'send' })
  // The hand leaves the mouse once the message is sent.
  .move('rest', { at: 'send.end+0.3', duration: 0.7 })
  .span('steps', 1.5, { at: 'send.end+0.25' })
  .camera('answer', { at: 'steps.end+0.1', duration: 1.1 })
  .type('answerText', ANSWER_TEXT, { id: 'stream', at: 'steps.end+1.3', cps: 110 })
  .span('chart', 0.8, { at: 'stream.end+0.05' })
  .type('nextText', NEXT, { id: 'next', at: 'chart.end', cps: 160 })
  .label('return', 'next.end+2.6')
  .camera('wide', { at: 'return', duration: 1.6 })
  .span('reset', 0.6, { at: 'return+0.2' })
  .span('again', 0.6, { at: 'reset.end' })
  .build();

/** The cursor shows once the app is open, and leaves once the message is sent. */
export const CURSOR = [[script.time('open.end'), script.time('send.end') + 0.6]] as const;
export const cursorOpacity = (t: number) => cursorShown(CURSOR, t);

export const REST_TIME = 0.3;

export const shots: Shots = {
  wide: { rect: { x: WINDOW.x - 24, y: WINDOW.y - 20, width: WINDOW.width + 48, height: WINDOW.height + 40 } },
  // The answer and its chart, close enough to read on a phone.
  answer: { rect: ANSWER, scale: 1.55, align: { x: 0.5, y: 0.5 } },
};

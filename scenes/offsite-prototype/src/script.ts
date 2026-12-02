import { cursorShown, timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { ANSWER_PARTS, NEXT } from './data.ts';

// World units are real UI pixels: a 1120 × 840 desktop (4:3), with Finder,
// Quick Look and the Claude desktop app at true size.
export const WORLD = { width: 1120, height: 840 };

export const FINDER: Rect = { x: 216, y: 136, width: 688, height: 520 };
export const FINDER_BAR = 52;
export const FINDER_HEAD = 32;
export const ROW = 32;
/** Quick Look floats over Finder, wider, so the columns fit. */
export const QUICK_LOOK: Rect = { x: 104, y: 176, width: 912, height: 440 };
export const CLAUDE: Rect = { x: 40, y: 40, width: 1040, height: 760 };
/** Where the hidden cursor rests between loops. */
export const REST: Point = { x: 1040, y: 760 };

/**
 * Directed from the workshop's simulator, with no recording (Patrick's plan,
 * November 30, 2026). The prototype is the practice's records plus an
 * off-the-shelf agent, so the video shows both: Plaza Bridge's folder in
 * Finder, Quick Look on two of its files (the claims, where one payer denies
 * everything, and the bank, where October 1 leaves $4,528), then the folder
 * open as a project in the Claude desktop app, the owner's question and an
 * answer with a chart. Camera: wide, close on the files, wide, close on
 * the answer, back to wide.
 */
export const script = timeline()
  .wait(0.8)
  .camera('files', { id: 'toFiles', duration: 1.1 })
  .move('row:claims', { at: 'toFiles.end-0.3', duration: 0.6, anchor: { x: 0.3, y: 0.5 } })
  .wait(0.5)
  .click('row:claims', { id: 'pickClaims' })
  .wait(0.25)
  .key('Space', { id: 'qlClaims' })
  .wait(2.4)
  .key('Space', { id: 'qlClaimsOff' })
  .wait(0.3)
  .move('row:bank', { duration: 0.55, anchor: { x: 0.3, y: 0.5 } })
  .wait(0.15)
  .click('row:bank', { id: 'pickBank' })
  .wait(0.25)
  .key('Space', { id: 'qlBank' })
  .wait(2.6)
  .key('Space', { id: 'qlBankOff' })
  .wait(0.3)
  .camera('wide', { id: 'toWide', duration: 1.1 })
  .wait(0.1)
  // The folder opens as a project in the Claude desktop app.
  .span('open', 0.6)
  .wait(0.2)
  .move('composer', { duration: 0.7, anchor: { x: 0.4, y: 0.35 } })
  .wait(0.15)
  .click('composer', { id: 'focus' })
  .wait(0.3)
  .key('⌘V', { id: 'paste' })
  .wait(0.55)
  .move('send', { duration: 0.45 })
  .wait(0.15)
  .click('send', { id: 'send' })
  .move('rest', { at: 'send.end+0.3', duration: 0.7 })
  .span('steps', 1.5, { at: 'send.end+0.25' })
  .camera('answer', { id: 'toAnswer', at: 'steps.end+0.1', duration: 1.1 })
  .type('answerText', ANSWER_PARTS.join(''), { id: 'stream', at: 'toAnswer.end+0.1', cps: 110 })
  .span('chart', 0.8, { at: 'stream.end+0.1' })
  .type('nextText', NEXT, { id: 'next', at: 'chart.end', cps: 160 })
  .label('return', 'next.end+2.6')
  .camera('wide', { id: 'back', at: 'return', duration: 1.6 })
  .span('reset', 0.6, { at: 'return+0.2' })
  .span('again', 0.6, { at: 'reset.end' })
  .build();

/** The hand is on the mouse for the files, then for the question; hidden while the camera moves and Claude works. */
export const CURSOR = [
  [script.time('toFiles.end') - 0.3, script.time('qlBankOff') + 0.4],
  [script.time('open.end'), script.time('send.end') + 0.6],
] as const;
export const cursorOpacity = (t: number) => cursorShown(CURSOR, t);

export const REST_TIME = 0.3;

export const shots: Shots = {
  wide: { rect: { x: 0, y: 0, width: WORLD.width, height: WORLD.height } },
  // Finder and Quick Look over it.
  files: { rect: { x: QUICK_LOOK.x - 16, y: FINDER.y - 16, width: QUICK_LOOK.width + 32, height: 684 - 16 }, scale: 1.1 },
  // The answer, its chart and the composer, 4:3. The transcript column is 640 wide and centered in the main pane.
  // It ends at the composer's top, so the shot never cuts through it.
  answer: { rect: { x: CLAUDE.x + 232 + (CLAUDE.width - 232 - 640) / 2 - 10, y: 168, width: 661, height: 496 }, scale: 1.4 },
};

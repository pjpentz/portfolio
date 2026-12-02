import { cursorShown, timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';
import { ANSWER_PARTS } from './data.ts';

// World units are real UI pixels: the Claude desktop app at true size, its
// sidebar hidden, with the chat on the left and the simulator's viewer open
// in its preview pane on the right. The card shows the whole window.
export const WORLD = { width: 1280, height: 960 };
// Shorter than 4:3, so zoomed out it doesn't stand too tall on the card (Patrick, November 30).
export const CLAUDE: Rect = { x: 40, y: 110, width: 1200, height: 740 };
/** The preview pane's width, and the chat column's. */
export const PANE = 880;
export const COLUMN = 296;
/** The viewer's own sidebar, inside the pane. */
export const VIEWER_SIDE = 256;
/** Where the hand rests after sending and between loops: low in the viewer, below the close shot and clear of every control. */
export const REST: Point = { x: 1180, y: 800 };
/** The preview pane, from its title bar down, as the close shot frames it. */
/** With room past the window's right and top edges, so the viewer doesn't touch the frame. */
const PANE_PAD = 32;
export const PANE_RECT: Rect = { x: CLAUDE.x + CLAUDE.width - PANE + 1, y: CLAUDE.y - PANE_PAD, width: PANE - 1 + PANE_PAD, height: (PANE - 1 + PANE_PAD) * 0.75 };

/**
 * Directed from the workshop's simulator, with no recording (Patrick,
 * November 30, 2026). The video opens on the viewer alone: Plaza Bridge's
 * Financial performance, where this month's income is behind its goal, with
 * Insurance open in the sidebar. The owner opens Outstanding claims, then
 * Unpaid insurance appointments, where every session since June 29 shows
 * Not filed.
 * Then the camera pulls back: the viewer was open in Claude's preview pane
 * all along. Only then does the question come in ("after the fact"), and
 * Claude answers from the same records. Back in on the viewer, a click on
 * Financial performance starts the loop again.
 */
export const script = timeline()
  .wait(2.2)
  .move('nav:outstanding-claims', { duration: 0.6, anchor: { x: 0.3, y: 0.5 } })
  .wait(0.15)
  .click('nav:outstanding-claims', { id: 'openClaims' })
  .wait(2.4)
  .move('nav:unpaid-insurance', { duration: 0.5, anchor: { x: 0.3, y: 0.5 } })
  .wait(0.15)
  .click('nav:unpaid-insurance', { id: 'openUnpaid' })
  .wait(2.4)
  // The pull back: Claude around the viewer.
  .camera('wide', { id: 'reveal', duration: 1.4 })
  .wait(0.3)
  .move('composer', { duration: 0.9, anchor: { x: 0.4, y: 0.3 } })
  .wait(0.15)
  .click('composer', { id: 'focus' })
  .wait(0.3)
  .key('⌘V', { id: 'paste' })
  .wait(0.5)
  .move('send', { duration: 0.45 })
  .wait(0.15)
  .click('send', { id: 'send' })
  .move('rest', { at: 'send.end+0.3', duration: 0.7 })
  .span('steps', 1.2, { at: 'send.end+0.2' })
  .type('answerText', ANSWER_PARTS.join(''), { id: 'stream', at: 'steps.end+0.1', cps: 110 })
  .label('return', 'stream.end+2.8')
  // Back in on the viewer, and a click on Financial performance brings the
  // loop's first page back, rather than a fade (Patrick, November 30).
  .camera('viewer', { id: 'back', at: 'return', duration: 1.4 })
  .move('nav:financial', { at: 'back.end-0.5', duration: 0.8, anchor: { x: 0.3, y: 0.5 } })
  .click('nav:financial', { id: 'toFinancial', at: 'back.end+0.45' })
  .span('settle', 0.6, { at: 'toFinancial.end' })
  .build();

/** The hand is on the mouse for the viewer's clicks and the question, then again for the click that closes the loop. */
export const CURSOR = [[0, script.time('send.end') + 1.2], [script.time('back') + 0.4, script.duration]] as const;
export const cursorOpacity = (t: number) => cursorShown(CURSOR, t);

export const REST_TIME = 1.0;

export const shots: Shots = {
  // The viewer alone, at about true size on a large card.
  viewer: { rect: PANE_RECT },
  // The whole Claude window around it.
  // More card around the window, so it sits smaller.
  wide: { rect: { x: -40, y: -30, width: WORLD.width + 80, height: WORLD.height + 60 } },
};

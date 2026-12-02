import { linear, timeline, type Shots } from '@portfolio/demo-engine';
import { phq9Note } from '@portfolio/ui-simplepractice';

// World units are real UI pixels: SimplePractice at 1440 wide, as Patrick's Figma
// frames draw it, in a plain app window with no browser bar, so the product carries the
// frame. The window is 926 tall, 26 more than Figma's 900, so the results shot's 4:3
// crop of the page ends on the window's own bottom edge (Patrick, October 10, 2026).
export const WORLD = { width: 1536, height: 1022 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 926 };
/** The page's top-left in the world: Figma frame coordinates add this. */
export const PAGE = { x: WINDOW.x, y: WINDOW.y };

/** Where the loop starts and ends, and the page's right margin beside the Save button, clear of the answer rows. */
export const SPOTS = { rest: { x: PAGE.x + 640, y: PAGE.y + 620 }, aside: { x: PAGE.x + 1398, y: PAGE.y + 760 } };

/** Where the row walk runs: the middle of the Since baseline column. */
const BASELINE = { x: 0.94, y: 0.5 };

/** A short scroll that brings the whole answer table, header to question 10, under the client header. */
export const TABLE_SCROLL = 300;

/** Uneven typing at about 13 characters a second, slower at spaces: quick, but readable as it goes. */
const typing = (text: string) => {
  let at = 0;
  return [...text].map((char, i) => {
    const key = at;
    at += char === ' ' ? 0.11 : ([0.065, 0.085, 0.07, 0.08][i % 4] ?? 0.075);
    return key;
  });
};

/**
 * Timing follows scoring.mp4 (10 fps, no recorder logs) through the row walk,
 * tightened: the walk scans the Since baseline column and stops on sleep and
 * concentration, the two answers that rose. Comments give the recording's
 * times. The recording scrolls to the end after the rows and back up; ours scrolls
 * once, a little, before them, and goes back up on the way to the Note button.
 * Then the story goes on past the recording, in SimplePractice's current note
 * flow: Note at the top opens the Add note flyout, and saving closes it with a
 * toast while the note lands at the top of the page.
 *
 * The camera moves three times: in to the score as the results page lands, out
 * to the whole page before the scoring guide opens, and back to wide for the
 * loop. The gauge sweeps as the push lands, so the viewer is close when it moves.
 */
export const script = timeline()
  .wait(0.3)
  .move('measure:phq9', { duration: 0.55, arc: 0.04, anchor: { x: 0.5, y: 0.8 } }) // 0.0–0.5
  .wait(0.13)
  .click('measure:phq9', { id: 'openResult' }) // 0.98
  .span('pageIn', 0.3, { at: 'openResult.end' })
  .camera('score', { at: 'openResult.end+0.15', duration: 1.1 })
  .span('gauge', 0.8, { at: 'openResult.end+0.85' })
  .wait(2.0)
  .move('scoringGuide', { duration: 0.6, arc: -0.04, anchor: { x: 0.15, y: 0.85 } }) // 2.2–2.8
  // Pull back to the whole page while the cursor rests, so the drawer opens on a still frame.
  .camera('results', { at: '>+0.13', duration: 1.1 })
  .wait(1.2)
  .click('scoringGuide', { id: 'openGuide' }) // 3.27
  .span('guideIn', 0.3, { at: 'openGuide.end' })
  .wait(1.0)
  // The recording clicks the backdrop at 4.78; ours uses the drawer's close button.
  .move('closeGuide', { duration: 1.0, arc: -0.05, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.25)
  .click('closeGuide', { id: 'closeGuide' })
  .span('guideOut', 0.2, { at: 'closeGuide.end' })
  .wait(0.3)
  // A short scroll brings the whole table into view before the row walk.
  .span('scrollDown', 0.6) // recorded 10.2, after the rows
  .wait(0.15)
  // Straight into sleep (3), the first red answer, then down the Since baseline
  // column past 4 to 6, each lifting as the cursor crosses it, to concentration (7).
  // The recording walks rows 1 to 4 down the Score column (5.2–9.0).
  .move('row:3', { id: 'toSleep', duration: 0.85, arc: 0.05, anchor: BASELINE })
  .wait(0.65)
  .move('row:4', { duration: 0.16, ease: linear, arc: 0, anchor: BASELINE })
  .move('row:5', { duration: 0.15, ease: linear, arc: 0, anchor: BASELINE })
  .move('row:6', { duration: 0.18, ease: linear, arc: 0, anchor: BASELINE })
  .move('row:7', { id: 'toFocus', duration: 0.3, arc: 0, anchor: BASELINE })
  .wait(0.9)
  // Back up to the Note button in one move: the page scrolls back as the cursor heads there.
  .label('toNote')
  .span('scrollUp', 0.8, { at: 'toNote' }) // recorded 11.7
  .move('addNote', { duration: 1.0, arc: 0.04, anchor: { x: 0.55, y: 0.6 } })
  .wait(0.25)
  .click('addNote', { id: 'openNote' })
  // The flyout slides in with its editor already focused.
  .span('noteOpen', 0.3, { at: 'openNote.end' })
  .wait(0.5)
  .type('noteEditor', phq9Note.text, { id: 'typeNote', keys: typing(phq9Note.text) })
  .wait(0.4)
  .move('saveNote', { duration: 0.8, arc: -0.04, anchor: { x: 0.5, y: 0.6 } })
  .wait(0.25)
  .click('saveNote', { id: 'saveNote' })
  // Saved: the flyout leaves, the note takes its place above the score, and the toast rises.
  .span('noteClose', 0.2, { at: 'saveNote.end' })
  .span('noteIn', 0.45, { at: 'saveNote.end+0.15' })
  .span('toastIn', 0.3, { at: 'saveNote.end+0.2' })
  .span('toastOut', 0.25, { at: 'toastIn.end+1.8' })
  // The cursor steps off Save into the right margin, so no answer row lights up under it as the page makes room.
  .move('aside', { at: 'saveNote.end+0.1', duration: 0.6, arc: -0.04 })
  .wait(1.1)
  // The long way up to the back arrow, slow enough that the cursor never jumps.
  .move('back', { duration: 1.5, arc: 0.04, anchor: { x: 0.5, y: 0.55 } })
  .wait(0.3)
  // The recording ends resting on the back arrow; ours clicks it, which reopens the chart.
  .click('back', { id: 'goBack' })
  .span('pageOut', 0.3, { at: 'goBack.end' })
  // Loop: rise back to wide on the Overview while the cursor drifts back to where it started.
  .label('return', 'goBack.end+0.9')
  .camera('wide', { at: 'return', duration: 1.6 })
  .move('rest', { at: 'return+0.2', duration: 1.3, arc: -0.04 })
  .build();

const page = (x: number, y: number, width: number, height: number) => ({ x: PAGE.x + x, y: PAGE.y + y, width, height });

// One set of shots at every card size. Shots without a scale stop at 100%.
export const shots: Shots = {
  // The whole window: Jamie's chart in SimplePractice.
  wide: { rect: { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height }, pad: 32 },
  // The client header, the score with its gauge, and the interpretation, at true size: a 4:3
  // crop whose bottom edge falls between the fourth and fifth answers. Large cards, where
  // true size would see past the window's bottom, go up to 110% and keep the frame inside it,
  // from just past the sidebar's border to the Message button.
  score: { rect: page(244, 72, 896, 672), scale: 1.1, align: { x: 0.1, y: 0.26 } },
  // The whole results page, from the top, so the drawers' titles show: header,
  // cards, answers, the scoring guide and Add note. A 4:3 crop exactly as tall as the
  // window, so the drawers' footers show and nothing past the window does. Its left
  // edge sits just past the sidebar's border and the page's own edge, which side by
  // side read as a double line (Patrick, October 10, 2026). Large cards go up to 110%
  // rather than see past the window.
  results: { rect: page(208, 1, 1232, 924), scale: 1.1 },
};

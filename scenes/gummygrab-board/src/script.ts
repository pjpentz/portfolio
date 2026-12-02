import { timeline, type Point, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: the recording's 1280 × 960 screen at 1×. Every
// rect below is measured from its full-resolution frames (see spec.md).
export const WORLD = { width: 1280, height: 960 };
export const FINDER = { x: 919, y: 695, width: 316, height: 252, titlebar: 52, header: 28, rowsTop: 780, row: 20 };
export const TOOLBAR = { x: 335.5, y: 904, width: 529, height: 48 };
/** Figma's quick-actions panel opens 8px above the toolbar, at its width. */
export const PANEL = { x: 335.5, y: 542, width: 529, height: 354 };
/** Figma's import grid at 3.1% zoom: 2880 × 1859 screenshots and 320 × 100 URL SVGs. */
export const IMPORT = { x: 370, y: 150, perRow: 5, rowPitch: 59.4, gap: 1.25, png: { width: 90.31, height: 58.29 }, svg: { width: 10.03, height: 3.14 } };
export const SELECTION = { x: 370, y: 150, width: 296, height: 296 };
/**
 * The plugin's board at 12.5% zoom, where Figma leaves the viewport: screenshots
 * resized to 1440 wide, 96px padding and spacing, sections 180px apart.
 */
export const BOARD = { x: 263, y: 161, width: 780, sectionPitch: 180, labelHeight: 24, labelGap: 6, bodyHeight: 148, pad: 12, gap: 12, shot: { width: 180, height: 116.2 } };

/** Canvas spots the cursor aims at: the marquee's corners. */
export const SPOTS = { marqueeFrom: { x: 348, y: 128 }, marqueeTo: { x: 690, y: 470 } };

/** Where the recording dropped the files, as an anchor in the canvas-sized drop target. */
const DROP: Point = { x: 522 / WORLD.width, y: 318 / WORLD.height };
/** Where the recording grabbed the second file. The loop starts and ends here. */
export const GRAB: Point = { x: 0.58, y: 0.6 };

/**
 * Timing is read from the recording's frames (no recorder logs for this take);
 * comments give its time for each beat. Patrick's cleanups add the marquee and the
 * toolbar click, so the middle is directed rather than copied. The camera stays
 * wide except for one close shot on the panel. Durations are relative:
 * lengthening one pause shifts everything after it.
 */
export const script = timeline()
  // The loop opens wide, with the cursor resting on a selected file in Finder.
  .wait(0.55)
  // A drag is a long press with a move inside it: mouse down here, up at the drop.
  .click('grabFile', { id: 'grab', press: 1.2 }) // 0.55
  .move('drop', { at: 'grab+0.08', duration: 1.07, arc: -0.05, anchor: DROP }) // 0.77–1.55, slowed a little
  .span('import', 0.15, { at: 'grab.end+0.4' }) // 2.40: the import lands; the recording waits 0.85s
  .wait(0.65)
  .move('marqueeFrom', { duration: 0.65, arc: 0.04 })
  .wait(0.25)
  // Patrick's cleanup: a marquee instead of the recording's Cmd+A at 3.50.
  .click('marqueeFrom', { id: 'marquee', press: 1.1 })
  .move('marqueeTo', { at: 'marquee+0.06', duration: 1.0, arc: -0.02 })
  .wait(0.4)
  .move('actions', { duration: 0.9, arc: 0.05, anchor: { x: 0.45, y: 0.6 } })
  .camera('menu', { at: '<+0.1', duration: 1.2 })
  .wait(0.3)
  // Patrick's cleanup: a visible toolbar click instead of the recording's shortcut at 5.10.
  .click('actions', { id: 'openActions' })
  .span('panelIn', 0.15, { at: 'openActions.end' })
  .wait(0.45)
  .move('action:GummyGrab', { duration: 0.75, arc: -0.04, anchor: { x: 0.24, y: 0.55 } })
  // Pull back while the cursor rests on GummyGrab, as the capture scene does before
  // Visible, so the camera is still when the board appears.
  .camera('board', { at: '>+0.13', duration: 1.1 })
  .wait(0.95)
  .click('action:GummyGrab', { id: 'runPlugin' }) // 6.30
  .span('pluginRuns', 0, { at: 'runPlugin.end+0.2' }) // 6.53: the panel closes; the selection stays
  .span('reveal', 0, { at: 'runPlugin.end+0.47' }) // 6.80: Figma jumps to the board in one frame
  // Loop: hold on the board, then rise slowly back to the opening while the board
  // clears and Finder returns.
  .label('return', 'reveal+2.6')
  .camera('wide', { at: 'return', duration: 1.6 })
  .span('reset', 0.7, { at: 'return+0.15' })
  .span('finderBack', 0.6, { at: 'return+0.55' })
  .move('grabFile', { at: 'return+0.3', duration: 1.3, arc: -0.04, anchor: GRAB })
  .build();

// One set of shots at every card size. Shots without a scale stop at 100%.
export const shots: Shots = {
  // The whole screen: Finder, the canvas and the toolbar.
  wide: { rect: { x: 0, y: 0, width: WORLD.width, height: WORLD.height } },
  // The quick-actions panel and the toolbar, so GummyGrab reads clearly.
  menu: { rect: { x: 330, y: 536, width: 540, height: 422 }, scale: 1.25, align: { x: 0.5, y: 1 } },
  // The whole board at true size.
  board: { rect: { x: 251, y: 149, width: 804, height: 562 } },
};

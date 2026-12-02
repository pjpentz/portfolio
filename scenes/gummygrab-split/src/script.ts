import { timeline, type Rect, type Shots, type View } from '@portfolio/demo-engine';

// World units are real UI pixels. Chrome sits on the left of the desk and Figma
// on the right. Finder sits inside Figma's lower-left corner, so once Figma comes
// forward it covers Finder completely.
export const WORLD = { width: 2956, height: 980 };
export const CHROME = { x: 48, y: 48, width: 1540, height: 880 };
/** Chrome anchors the popup's right edge 17px past the toolbar button's center. */
export const POPUP = { width: 232, right: 115, top: 40 };
/** The 320-wide window Chrome opens for narrow captures, offset as in the recording. */
export const CAPTURE = { x: CHROME.x + 22, y: CHROME.y + 24, width: 320, titleBar: 28, viewport: 656 };
/** Figma's desktop app with its UI hidden: the 42px tab bar from Patrick's screenshot, then the canvas. */
export const FIGMA = { x: 1748, y: 48, width: 1160, height: 880, tabBar: 42 };
export const FINDER = { x: FIGMA.x + 24, y: FIGMA.y + FIGMA.height - 252 - 24, width: 340, height: 252 };
/** Figma's canvas inside its window. */
export const CANVAS: Rect = { x: FIGMA.x, y: FIGMA.y + FIGMA.tabBar, width: FIGMA.width, height: FIGMA.height - FIGMA.tabBar };

// ---------- Figma canvas, in canvas units (100% zoom) ----------

/**
 * Patrick's comparison reads left to right, good then bad: GummyGrab's slot on
 * the left, his GoFullPage shot on the right, placed at 320 wide.
 */
export const GOFULLPAGE: Rect = { x: 448, y: 0, width: 320, height: 8148 };
/**
 * The pieces land in the left slot. With no section, the plugin puts its stack
 * at the selection's top-left, so the restacked shot lines up 128 left of GoFullPage.
 * Figma lays the dropped files out to the right of that corner, over the GoFullPage
 * shot, until the plugin stacks them.
 */
export const DROP_ORIGIN = { x: 0, y: GOFULLPAGE.y };
/** Patrick's labels sit this far above both shots. */
export const LABEL = { top: -84, height: 60 };
/** Pieces as captured (2x PNGs), in Finder's order, which is also the order Figma lays them out. */
export const PIECES = [
  { n: 5, height: 47 },
  { n: 4, height: 4096 },
  { n: 3, height: 4096 },
  { n: 2, height: 4096 },
  { n: 1, height: 4096 },
] as const;
/** Figma's grid for a multi-file drop: three columns, 40 apart, at the files' pixel size. */
export const DROP_GRID = { columns: 3, gap: 40, cell: { width: 640, height: 4096 } };
/** The plugin resizes each piece to the capture width and trims 1px off its height. */
export const STACKED_WIDTH = 320;
export const stackedHeight = (pixels: number) => pixels / 2 - 1;
export const STACK_HEIGHT = PIECES.reduce((sum, piece) => sum + stackedHeight(piece.height), 0);
/** The plugin's output: one group, the pieces stacked by sort number. */
export const STACK: Rect = { x: DROP_ORIGIN.x, y: DROP_ORIGIN.y, width: STACKED_WIDTH, height: STACK_HEIGHT };

/**
 * Figma viewports: screen = canvas * scale + (x, y), relative to the canvas's
 * top-left. `before` shows the GoFullPage shot and the room beside it; `organized`
 * is where scrollAndZoomIntoView leaves the stack; `compare` frames the tops of
 * both shots and their labels.
 */
const fit = (center: { x: number; y: number }, scale: number): View => ({
  scale,
  x: CANVAS.width / 2 - center.x * scale,
  y: CANVAS.height / 2 - center.y * scale,
});
export const VIEWPORTS = {
  before: fit({ x: 1000, y: 4074 }, 0.092),
  organized: fit({ x: STACK.x + STACK.width / 2, y: STACK.y + STACK.height / 2 }, 0.095),
  compare: { scale: 1.2, x: CANVAS.width / 2 - 384 * 1.2, y: 40 - LABEL.top * 1.2 },
} satisfies Record<string, View>;

/**
 * The canvas point a pinch from `organized` to `compare` holds still, in canvas
 * screen pixels. The cursor rests there while Figma zooms around it.
 */
export function pinchPoint(a: View, b: View) {
  const x = (b.x - a.x) / (a.scale - b.scale);
  const y = (b.y - a.y) / (a.scale - b.scale);
  return { x: x * a.scale + a.x, y: y * a.scale + a.y };
}

/**
 * Lean version of split-shots (see spec.md): Patrick's direction drops Show in
 * Finder, the cut and paste and the zoom toast, and speeds up the capture.
 * Anchors for the popup clicks follow the recording's Full page click.
 */
export const script = timeline()
  // The loop opens on the popup the toolbar click just opened.
  .wait(0.15)
  .move('splitLong', { duration: 0.55, anchor: { x: 0.42, y: 0.6 } })
  .wait(0.3)
  .click('splitLong', { id: 'checkSplit' })
  .wait(0.35)
  .move('fullPage', { duration: 0.6, arc: -0.03, anchor: { x: 0.6, y: 0.62 } })
  // Pull back while the cursor rests on Full page, so the capture window has room.
  .camera('chrome', { at: '>+0.13', duration: 1.1 })
  .wait(0.85)
  .click('fullPage', { id: 'capture' })
  .wait(0.15)
  .span('openCapture', 0.12) // Chrome opens a 320-wide window for the capture
  // GummyGrab captures one screen at a time. Shown: the first screens, then the end.
  .wait(0.33)
  .label('screen2')
  .wait(0.24)
  .label('screen3')
  .wait(0.24)
  .label('lastScreen')
  .wait(0.38)
  .label('captured') // window and popup close; the five pieces download
  .span('bubble', 0.12, { at: 'captured+0.05' })
  .span('downloads', 0.62, { at: 'captured' }) // one indicator per piece, staggered
  .span('downloadsSettle', 0.6, { at: 'downloads.end+0.4' })
  .wait(0.8)
  // Across the desk to Finder, which lists the new files.
  .move('file:5', { duration: 1.15, arc: 0.04, anchor: { x: 0.36, y: 0.55 } })
  .camera('finder', { at: '<+0.05', duration: 1.2 })
  .wait(0.25)
  .click('file:5', { id: 'select5' })
  .wait(0.15)
  .move('file:1', { duration: 0.35, arc: -0.03, anchor: { x: 0.42, y: 0.5 } })
  .wait(0.2)
  .click('file:1', { id: 'select1' }) // shift-click: all five
  .wait(0.25)
  // Drag the selection onto the canvas beside the GoFullPage shot.
  .click('file:1', { id: 'drag', press: 1.33, at: '+0' })
  .wait(0.1)
  .move('dropSpot', { duration: 0.9, arc: -0.05 })
  .camera('figma', { at: '<+0.35', duration: 1.1 })
  .wait(0.33) // mouse up: Figma lays the pieces out, selected
  .wait(0.3)
  // Clicking the canvas brings Figma forward without changing the selection.
  .move('canvasSpot', { duration: 0.4, arc: 0.03 })
  .wait(0.2)
  .click('canvasSpot', { id: 'focusFigma' })
  .wait(0.3)
  .key('⌘K', { id: 'quickActions' })
  .span('openActions', 0.12, { at: 'quickActions' })
  .wait(0.3)
  .move('action:GummyGrab', { duration: 0.45, anchor: { x: 0.14, y: 0.55 } })
  .wait(0.28)
  .click('action:GummyGrab', { id: 'runPlugin' })
  .wait(0.3)
  .label('organized') // the plugin restacks the pieces and zooms to them
  .span('toast', 2.4, { at: 'organized+0.05' })
  .wait(0.8)
  .move('pinchSpot', { duration: 0.5, arc: 0.03 })
  .wait(0.1)
  .span('zoomIn', 1.4) // a trackpad pinch around the cursor
  .camera('compare', { at: '<', duration: 1.4 })
  .wait(2.4) // the comparison
  // Loop: back across the desk; reset Figma, Finder and the popup while they're off screen.
  .move('extension', { duration: 1.3, arc: -0.04 })
  .camera('close', { at: '<+0.1', duration: 1.4 })
  .label('offscreen', '<+0.9')
  .wait(0.6)
  .click('extension', { id: 'reopen' })
  .wait(0.3)
  .build();

const chromeRight = CHROME.x + CHROME.width;
const popupLeft = chromeRight - POPUP.right - POPUP.width;

export const shots: Shots = {
  // Popup and the browser's top-right corner, zoomed past 100% so the extension reads clearly.
  close: { rect: { x: popupLeft - 40, y: CHROME.y - 32, width: chromeRight + 32 - (popupLeft - 40), height: 460 }, scale: 1.4, align: { x: 1, y: 0 } },
  // The whole Chrome window: the capture window opens at its left, the downloads at its right.
  chrome: { rect: { x: CHROME.x, y: CHROME.y, width: CHROME.width, height: CHROME.height }, pad: 40 },
  // Finder and the canvas beside it, where the files land.
  finder: { rect: { x: FINDER.x - 16, y: CANVAS.y + 180, width: 600, height: FINDER.y + FINDER.height + 16 - (CANVAS.y + 180) } },
  // The Figma window.
  figma: { rect: { x: FIGMA.x, y: FIGMA.y, width: FIGMA.width, height: FIGMA.height }, pad: 40 },
  // The tops of both shots after the pinch, cut at the traffic lights' divider so no light is half in frame.
  compare: { rect: { x: CANVAS.x + 92, y: CANVAS.y, width: CANVAS.width - 184, height: 600 } },
};

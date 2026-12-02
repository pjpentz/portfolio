import { timeline, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: the popup is 232px wide, as in Chrome.
export const WORLD = { width: 1640, height: 980 };
export const BROWSER = { x: 48, y: 48, width: 1540, captureWidth: 1440, height: 880, toolbar: 48 };
/** Chrome anchors the popup under the toolbar button: 17px past its center. */
export const POPUP = { width: 232, right: 115, top: 40 };

/**
 * Timing follows the FocuSee logs for capture-shot (see spec.md). Comments give
 * the reference time of each click or keystroke in export seconds. Durations are
 * relative, so lengthening one pause shifts everything after it. Anchors are
 * where the recorded clicks fell inside each control (the studio's "Original spot").
 */
export const script = timeline()
  // The loop opens on the popup the toolbar click just opened.
  .wait(0.12)
  .move('addSection', { duration: 0.42, anchor: { x: 0.63, y: 0.88 } })
  .wait(0.4)
  .click('addSection', { id: 'addSection' }) // 0.94
  .span('addRow', 0.24, { at: 'addSection.end' }) // the new row opens instead of popping in
  .wait(0.5)
  .type('newSection', 'Home', { id: 'typeHome', keys: [0, 0.08, 0.13, 0.21] }) // recorded 1.72–2.04; typed faster
  .wait(0.2)
  .key('Enter', { id: 'commitHome' }) // 2.32
  .wait(0.6)
  .move('width', { duration: 0.66, anchor: { x: 0.38, y: 0.39 } })
  .wait(0.2)
  .click('width', { id: 'openWidth' }) // 3.78: focus, then Chrome's recent-width list
  // From here to Visible the recording's pauses are tightened for pace.
  .wait(0.3)
  .move('preset1440', { duration: 0.55, arc: 0.03, anchor: { x: 0.12, y: 0.89 } })
  .wait(0.35)
  .click('preset1440', { id: 'pick1440' }) // recorded 6.02 after a 1s hover
  .wait(0.3)
  .move('note', { duration: 0.35, anchor: { x: 0.39, y: 0.65 } })
  .wait(0.25)
  .click('note', { id: 'focusNote' }) // recorded 7.22
  .wait(0.45)
  .type('note', 'Nice!', { id: 'typeNote', keys: [0, 0.055, 0.12, 0.155, 0.3] }) // recorded 8.17–8.70
  .wait(0.55)
  .move('includeUrl', { duration: 0.45, anchor: { x: 0.67, y: 0.69 } })
  .wait(0.3)
  .click('includeUrl', { id: 'checkUrl' }) // recorded 10.99
  .wait(0.4)
  .move('visible', { duration: 1.2, anchor: { x: 0.82, y: 0.71 } })
  // The recording pulls back while the cursor rests on Visible, before the click.
  .camera('wide', { at: '>+0.13', duration: 1.1 }) // 12.98
  .wait(1.04)
  .click('visible', { id: 'capture' }) // 13.89
  .wait(0.13)
  .span('narrow', 0.1) // 14.08: window snaps so the viewport is 1440
  .wait(0.17)
  .span('restore', 0.1) // 14.35: width restores and the popup closes
  .span('bubble', 0.12, { at: 'restore.end' }) // Chrome's download bubble
  .span('pulsePng', 0.26, { at: 'restore.end' }) // PNG download indicator
  .span('pulseSvg', 0.26, { at: 'restore.end+0.22' }) // note/URL SVG indicator
  .wait(1.05)
  .click('page', { id: 'dismiss' }) // 15.51: a click on the page closes the bubble
  .span('downloadsSettle', 0.6, { at: '>+0.2' })
  // A visitor's first play starts once the toolbar icon has settled. It holds
  // the whole window for half a second, then plays the return below.
  .wait(1.3)
  // Loop: return to the toolbar and reopen the popup. Fields reset while it is closed.
  .move('extension', { duration: 0.8, arc: -0.04 })
  .camera('close', { at: '<+0.35', duration: 1.2 })
  .wait(0.8)
  .click('extension', { id: 'reopen' })
  .wait(0.3)
  .build();

const right = BROWSER.x + BROWSER.width;
const popupLeft = right - POPUP.right - POPUP.width;

// Popup, recent-width list and the browser's top-right corner, zoomed past 100% so the
// extension reads clearly. Text stays sharp; the camera redraws it at this scale.
const close = { rect: { x: popupLeft - 40, y: BROWSER.y - 32, width: right + 32 - (popupLeft - 40), height: 460 }, scale: 1.4, align: { x: 1, y: 0 } };

// One composition at every card size, so small cards tell the same story.
export const shots: Shots = {
  close,
  // The whole window, so the resize and download feedback read clearly.
  wide: { rect: { x: BROWSER.x, y: BROWSER.y, width: BROWSER.width, height: BROWSER.height }, pad: 40 },
};

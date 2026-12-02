import { timeline, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: SimplePractice at 1440 × 900, as Patrick's Figma
// frames draw it, in a plain app window with no browser bar, so the product carries the frame.
export const WORLD = { width: 1536, height: 996 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 900 };
/** The page's top-left in the world: Figma frame coordinates add this. */
export const PAGE = { x: WINDOW.x, y: WINDOW.y };

/** Where the loop starts and ends: below the chart's Share button. */
export const REST = { x: PAGE.x + 1010, y: PAGE.y + 150 };

/**
 * Timing follows shareflow.mp4 (10 fps, no recorder logs); comments give its
 * times. The clicks keep the recording's pace. The camera moves three times: in
 * to the Measures rows, out to the share flow's column before Continue, and
 * back to wide for the loop.
 *
 * One move at a time: the share flow lands and holds still for a beat, then the
 * camera pushes in while the cursor heads for PHQ-9. The recording scrolls the
 * list to reach Measures; ours leaves out the signed documents, so Measures is
 * already in view and nothing scrolls.
 */
export const script = timeline()
  .wait(0.5)
  .move('share', { duration: 0.5, arc: -0.04, anchor: { x: 0.67, y: 0.8 } })
  .wait(0.25)
  .click('share', { id: 'openShare' }) // 1.15
  .span('shareIn', 0.32, { at: 'openShare.end' }) // the prototype's slide up, 0.3s ease-out
  .label('toMeasures', 'shareIn.end+0.3')
  .camera('measures', { at: 'toMeasures', duration: 1.1 })
  // The cursor sets off for PHQ-9 a beat before the push, so the zoom never
  // shoves it back the way it came. The recording clicks the PHQ-9 label, which checks its box.
  .wait(0.42)
  .move('label:PHQ-9', { id: 'toPhq9', duration: 1.35, arc: 0.04, anchor: { x: 0.2, y: 0.55 } }) // 2.5–3.0
  .wait(0.12)
  .click('label:PHQ-9', { id: 'checkPhq9' }) // 3.2
  .span('checkIn', 0.18, { at: 'checkPhq9.end' })
  .wait(0.45)
  .move('frequency:PHQ-9', { duration: 0.45, arc: -0.03, anchor: { x: 0.1, y: 0.6 } }) // 3.6–4.2
  .wait(0.15)
  .click('frequency:PHQ-9', { id: 'openFrequency' }) // 4.3
  .wait(0.35)
  .move('option:before-every-appointment', { duration: 0.3, arc: 0, anchor: { x: 0.22, y: 0.45 } }) // 4.8–5.2
  .wait(0.35)
  .click('option:before-every-appointment', { id: 'pickFrequency' }) // 5.55
  .span('helperIn', 0.24, { at: 'pickFrequency.end' })
  // Read the helper line, then pull back to the share flow while the cursor rests.
  .camera('flow', { at: 'pickFrequency.end+0.45', duration: 1.1 })
  .wait(0.85)
  .move('continue', { id: 'toContinue', duration: 0.85, arc: 0.04, anchor: { x: 0.5, y: 0.85 } }) // 6.9–7.3
  .wait(0.2)
  // Each step settles and holds long enough to read what the clinician sees.
  .click('continue', { id: 'toEmail' }) // 7.38
  .span('stepEmail', 0.45, { at: 'toEmail.end' })
  .wait(1.4)
  .click('continue', { id: 'toReview' }) // 8.18
  .span('stepReview', 0.45, { at: 'toReview.end' })
  .wait(2.0)
  .click('continue', { id: 'complete' }) // 9.88
  .span('saving', 1.4, { at: 'complete.end' }) // the prototype waits 2s; the recording 1.5s
  // The dialog lets go, the share flow slides back down, and the toast drops in.
  .span('savingOut', 0.15, { at: 'saving.end' })
  .span('shareOut', 0.3, { at: 'saving.end+0.05' })
  .span('toastIn', 0.25, { at: 'shareOut.end-0.08' })
  .wait(2.0)
  .move('toastClose', { duration: 1.0, arc: -0.04, anchor: { x: 0.5, y: 0.5 } }) // 11.6–12.3
  // A short beat on the toast, close it, then rise back to wide while the cursor drifts home.
  .wait(0.6)
  .click('toastClose', { id: 'closeToast' })
  .span('toastOut', 0.15, { at: 'closeToast.end' })
  .label('return', 'closeToast.end+0.35')
  .camera('wide', { at: 'return', duration: 1.6 })
  .move('rest', { at: 'return+0.15', duration: 1.3, arc: 0.04 })
  .build();

const page = (x: number, y: number, width: number, height: number) => ({ x: PAGE.x + x, y: PAGE.y + y, width, height });

// One set of shots at every card size. Shots without a scale stop at 100%.
export const shots: Shots = {
  // The whole window: Jamie's chart, then the share flow over it.
  wide: { rect: { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height }, pad: 32 },
  // The Measures rows: checkbox, frequency and its menu, at 4:3 so every size shows the same
  // crop. The left edge sits before the checkboxes and the right edge in the gap between the
  // frequency select and Last shared, so no word is cut. Large cards see more to the right, up
  // to the sheet's edge, past Continue to email.
  measures: { rect: page(8, 274, 689, 517), scale: 1.3, align: { x: 0, y: 0.5 } },
  // The share flow's column, its footer buttons, and the chart's toast after it closes.
  flow: { rect: page(0, 0, 1044, 900) },
};

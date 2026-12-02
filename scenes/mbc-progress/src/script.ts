import { smooth, timeline, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: SimplePractice at 1440 × 900, as Patrick's Figma
// frames draw it, in a plain app window with no browser bar, so the product carries the frame.
export const WORLD = { width: 1536, height: 996 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 900 };
/** The page's top-left in the world: Figma frame coordinates add this. */
export const PAGE = { x: WINDOW.x, y: WINDOW.y };

/** The loop starts and ends with the cursor resting here, on the Overview tab it just clicked. */
export const OVERVIEW_TAB = { x: 0.55, y: 0.6 };
/**
 * Where the cursor waits while the charts draw: just above GAD-7's card, over
 * its third check-in (x 574 on the page), so it can drop straight into that
 * column without crossing the others.
 */
export const ABOVE_GAD = { x: PAGE.x + 574, y: PAGE.y + 260 };

/** GAD-7's card on the Measures tab, in page coordinates (MeasuresTab's defaults). */
const GAD = { top: 268 };
const page = (x: number, y: number, width: number, height: number) => ({ x: PAGE.x + x, y: PAGE.y + y, width, height });

/**
 * Timing follows visualizations.mp4 (10 fps, no recorder logs), tightened and
 * extended. The recording opens on the Measures tab; ours opens on the Overview,
 * the same frame the other two MBC videos start from, and clicks into Measures
 * so the charts have a reason to draw. In Patrick's prototype every reveal on the
 * tab is a hover: the tooltips, then the legend focusing Total and Part A.
 * Comments give the recording's times.
 *
 * The camera makes one move from wide straight to GAD-7, close, after the tab
 * click; the lines rise as it lands. It then follows the cursor down to
 * ASRS-v1.1 and rises back to wide as the cursor returns to the Overview tab.
 */
export const script = timeline()
  .wait(0.6)
  .move('tab:measures', { duration: 0.5, arc: -0.04, anchor: { x: 0.45, y: 0.55 } })
  .wait(0.25)
  .click('tab:measures', { id: 'openMeasures' })
  .span('tabIn', 0.3, { at: 'openMeasures.end' })
  .camera('gad', { at: 'openMeasures.end+0.2', duration: 1.2 })
  // Both charts load together over 1 s, as amCharts' series.appear(1000) does.
  .span('drawGad', 1.0, { at: 'openMeasures.end+0.95' })
  .span('drawAsrs', 1.0, { at: 'drawGad' })
  // Off the tab and above GAD-7 while the camera pushes in, then still while the lines draw.
  .wait(0.15)
  .move('aboveGad', { duration: 0.7, arc: -0.04 })
  .wait(1.35)
  // Straight down into the third check-in, so its tooltip is the first one shown.
  // The recording opens with the cursor already there.
  .move('point:gad7:2', { id: 'toGad', duration: 0.5, arc: 0, anchor: { x: 0.5, y: 0.42 } }) // tooltip at 0.2
  .wait(1.2)
  // Across the check-ins: the tooltip follows, down to 9 in late July…
  .move('point:gad7:7', { duration: 1.4, ease: smooth, arc: 0.02, anchor: { x: 0.5, y: 0.7 } })
  .wait(0.55)
  // …and back up to 15 in August, the relapse.
  .move('point:gad7:8', { duration: 0.4, arc: 0, anchor: { x: 0.5, y: 0.3 } })
  .wait(1.1)
  .move('point:asrs:9', { id: 'toAsrs', duration: 0.95, arc: -0.04, anchor: { x: 0.62, y: 0.4 } }) // 2.2–2.4
  .camera('asrs', { at: '<', duration: 0.95 })
  .wait(1.3)
  .move('legend:asrs:total', { id: 'toTotal', duration: 0.6, arc: 0.04, anchor: { x: 0.2, y: 0.55 } }) // 4.4–5.0
  .wait(0.85)
  .move('legend:asrs:partA', { id: 'toPartA', duration: 0.35, arc: -0.03, anchor: { x: 0.24, y: 0.5 } }) // 5.2–5.8
  // Loop: hold on Part A, then back to the Overview tab as the camera rises.
  // Leaving the legend brings every line back.
  .wait(1.8)
  .label('return')
  .camera('wide', { at: 'return', duration: 1.6 })
  .move('tab:overview', { duration: 1.1, arc: 0.04, anchor: OVERVIEW_TAB })
  .wait(0.2)
  .click('tab:overview', { id: 'openOverview' })
  .span('tabOut', 0.3, { at: 'openOverview.end' })
  .build();

// One set of shots at every card size. Shots without a scale stop at 100%.
export const shots: Shots = {
  // The whole window: SimplePractice's chart for Jamie, Measures tab.
  wide: { rect: { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height }, pad: 32 },
  // Each chart's plot, scale and legend, with room above for the tooltip, past true size. Both
  // are 4:3 crops, so every size shows the same one. Their left edge falls between the change
  // lines and the y-axis, and the right edge between the cards and the right rail. GAD-7's top
  // sits under the range control, and ASRS-v1.1's between GAD-7's 15 and 12, where the right rail
  // also has a gap, since large cards show it.
  gad: { rect: page(412, GAD.top - 14, 717, 538), scale: 1.25, align: { x: 0, y: 0 } },
  asrs: { rect: page(412, 354, 717, 538), scale: 1.25, align: { x: 0, y: 0 } },
};

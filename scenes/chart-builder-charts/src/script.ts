import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: four of the tool's chart cards, each 540 px
// wide, two by two. A still; the timeline only holds the frame.
export const CARD_WIDTH = 540;
export const GAP = 24;
const MARGIN = 48;
export const GRID: Rect = { x: MARGIN, y: MARGIN, width: CARD_WIDTH * 2 + GAP, height: 392 * 2 + GAP };
export const WORLD = { width: GRID.width + MARGIN * 2, height: GRID.height + MARGIN * 2 };
/** Each card's chart, inside its padding and border. */
export const CHART_WIDTH = CARD_WIDTH - 48 - 2;

/**
 * Four views the tool made from Patrick's saved data (December 10, 2026), one
 * from each of four reports: Clients seen, Avg weekly completed appointments by
 * clinician, Overall cancellation & no show rate, and Income.
 */
export const script = timeline().wait(1).build();
export const STATIC_TIME = 0.5;

const HEIGHT = GRID.height + MARGIN * 2;
export const shots: Shots = {
  // The whole grid, centred, with the same margin above and below as the world gives it.
  grid: { rect: { x: GRID.x + GRID.width / 2 - (HEIGHT * 4) / 3 / 2, y: 0, width: (HEIGHT * 4) / 3, height: HEIGHT } },
};

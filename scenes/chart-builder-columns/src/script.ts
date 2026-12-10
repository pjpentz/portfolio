import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: the Configure data wizard on its own, at the
// tool's 90% by 85% of a 1094 × 846 browser, so it shows the calculated column
// from its name down to its denominator. No window or overlay around it, so it
// shows at about the video's scale. A still; the timeline only holds the frame.
// The margins keep the card's 4:3 with room around the wizard, as in the video.
const MARGIN = { x: 76, y: 67 };
export const WIZARD: Rect = { x: MARGIN.x, y: MARGIN.y, width: 985, height: 719 };
export const WORLD = { width: WIZARD.width + MARGIN.x * 2, height: WIZARD.height + MARGIN.y * 2 };
/** How far the column list is scrolled: past the two raw columns, so the calculated one's name sits at the top. Measured. */
export const SCROLL = 1033;

/**
 * Column config, scrolled to the average (Patrick, December 10, 2026): it
 * divides total completed appointments by total weeks, and the preview beside
 * it spreads the pasted row across the years it covers.
 */
export const script = timeline().wait(1).build();
export const STATIC_TIME = 0.5;

export const shots: Shots = {
  // The whole world: the wizard with room around it, about 79% on the 896 card.
  wizard: { rect: { x: 0, y: 0, width: WORLD.width, height: WORLD.height } },
};

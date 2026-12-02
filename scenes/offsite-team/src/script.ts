import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: two of the pairs' pages side by side on
// the card, drawn still.
export const WORLD = { width: 1120, height: 840 };
/** Two FigJam image frames of one size, side by side and centered: the forecast first, since the story names it. */
const CARD = { width: 544, height: 584 };
const GAP = 24;
const LEFT = (1120 - 2 * CARD.width - GAP) / 2;
const TOP = (840 - CARD.height) / 2;
export const FORECAST_RECT: Rect = { x: LEFT, y: TOP, ...CARD };
export const EXPLAINER: Rect = { x: LEFT + CARD.width + GAP, y: TOP, ...CARD };

/**
 * Still (Patrick, November 30, 2026): some of what the team built in the
 * workshop's second half hour, recreated cleanly rather than shown as screen
 * captures, with no faces or call. The timeline only holds the frame.
 */
export const script = timeline().wait(1).build();
export const STATIC_TIME = 0.5;

export const shots: Shots = {
  // More card around the two, so they sit smaller and don't feel crammed.
  board: { rect: { x: -64, y: -48, width: WORLD.width + 128, height: WORLD.height + 96 } },
};

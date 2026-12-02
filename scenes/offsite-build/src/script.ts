import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are FigJam pixels at 100%: a small board on the demo card,
// 896 × 672, drawn still.
export const WORLD = { width: 896, height: 672 };

/** The steps run down one column; the reviewer sits beside the builder, and the way back runs up the left. */
const COL = { x: 128, width: 360 };
export const NODES = {
  idea: { ...COL, y: 32, height: 100 },
  planner: { ...COL, y: 164, height: 92 },
  builder: { ...COL, y: 288, height: 92 },
  reviewer: { x: 544, y: 288, width: 296, height: 92 },
  tester: { ...COL, y: 412, height: 92 },
  result: { ...COL, y: 536, height: 72 },
} satisfies Record<string, Rect>;
/** The way back, from the builder up to the planner, left of the column. */
export const LOOP_X = 72;

/**
 * Drawn from Patrick's account (docs/private/projects/analytics-offsite.md,
 * "How it was built"). Still since November 30, 2026: Patrick asked for a
 * figure rather than a video, in FigJam's look, that makes sense to someone
 * reading it cold. The timeline only holds the frame.
 */
export const script = timeline().wait(1).build();

export const STATIC_TIME = 0.5;

export const shots: Shots = {
  // More canvas around the board, so the figure sits a little smaller (Patrick, November 30).
  board: { rect: { x: -56, y: -42, width: WORLD.width + 112, height: WORLD.height + 84 } },
};

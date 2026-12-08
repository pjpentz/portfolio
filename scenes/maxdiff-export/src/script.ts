import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: a Terminal window on the card, drawn still.
export const WORLD = { width: 896, height: 672 };
/** The window: its title bar, then the command and all 33 lines it printed. */
export const TERMINAL: Rect = { x: 138, y: 40, width: 620, height: 592 };

/**
 * The export script's run on January 3, 2026, after the survey closed: the
 * command and what it printed (Patrick, December 8, 2026). A still; the
 * timeline only holds the frame.
 */
export const script = timeline().wait(1).build();
export const STATIC_TIME = 0.5;

/** The view's height: the window with 78 px above and below, so it shows at 90% on the card. */
const VIEW = 747;

export const shots: Shots = {
  window: { rect: { x: TERMINAL.x + TERMINAL.width / 2 - (VIEW * 2) / 3, y: TERMINAL.y + TERMINAL.height / 2 - VIEW / 2, width: (VIEW * 4) / 3, height: VIEW } },
};

/*
 How things arrive in the redesign, in one place. A page's blocks, and a
 week's appointments, rise 8 px and fade in one after another (motion.css).
 --enter runs 0..1 over ENTER_SECONDS for a page; each block sets out
 ENTER_STEP after the one before and rises over ENTER_RISE, both in --enter's
 units: 35 ms apart, 0.25 s each.
*/

/**
 * How long a page's arrival takes, in seconds. Scenes give their enter spans
 * this length; the stagger in motion.css is laid out across it.
 */
export const ENTER_SECONDS = 0.5;
export const ENTER_STEP = 0.07;
export const ENTER_RISE = 0.5;

/** One block's rise, in seconds. */
export const RISE_SECONDS = ENTER_RISE * ENTER_SECONDS;
/** Between one block setting out and the next, in seconds. */
export const STEP_SECONDS = ENTER_STEP * ENTER_SECONDS;

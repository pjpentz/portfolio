import { cursorShown, timeline, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: a FigJam canvas at 100% zoom. One group's
// section on the left, the takeaways wall on the right.
export const WORLD = { width: 2500, height: 1160 };
/** How far the dot grid runs past the world, so no card size sees the canvas end. */
export const BLEED = 800;

/** The board's intro: what the workshop is, and the plan. */
export const ABOUT: Rect = { x: 80, y: 80, width: 520, height: 560 };
export const SECTION: Rect = { x: 700, y: 80, width: 760, height: 1000 };
export const TAKE: Rect = { x: 1540, y: 80, width: 880, height: 640 };

/** Inside the section, in world units. */
export const BAND_1 = { y: SECTION.y + 84 };
export const PROMPT_CARD: Rect = { x: SECTION.x + 24, y: SECTION.y + 196, width: 320, height: 176 };
export const FEEDBACK: Rect = { x: SECTION.x + 368, y: SECTION.y + 196, width: 368, height: 268 };
/** Group 4's sticky from Round 1, under the prompt. */
export const MOMENT_STICKY: Rect = { x: SECTION.x + 24, y: SECTION.y + 388, width: 320, height: 130 };
// Low enough that Round 1's shot never shows it, at any card size.
export const STORY_CARD: Rect = { x: SECTION.x + 24, y: SECTION.y + 610, width: 712, height: 150 };
export const BAND_2 = { y: SECTION.y + 796 };
/** Where the cover lands once it's dragged off the story: on the canvas beside the section. */
export const COVER_OFF = { x: 700, y: 190 };
/** Where on the cover the cursor grabs it. */
export const GRAB = { x: 0.7, y: 0.45 };
/** Where the hidden cursor rests between loops, clear of the cards. */
export const REST = { x: SECTION.x + SECTION.width - 40, y: SECTION.y + 40 };

/** Takeaway stickies: FigJam's square, four across, two down, nudged by hand (data.ts). */
export const STICKY = { width: 196, height: 228, gap: 16, top: TAKE.y + 104, left: TAKE.x + 28 };

/**
 * Directed, with no recording (Patrick's plan, November 25, 2026): one real
 * thread through Patrick's own group. Round 1's prompt, then the group's
 * feedback as it's written: the answers felt visual, but the first result
 * looked very confident. The cover comes off the practice's story: there was
 * no single right answer. Then the takeaways wall fills, every group's. Three
 * camera moves: Round 1, the story, the wall; then back.
 */
export const script = timeline()
  // The board's intro first, so the video says it's a workshop before anything else.
  // Long enough to take in, short enough that it reads as a video (Patrick, November 30).
  .wait(2.6)
  .camera('round1', { id: 'toRound1', duration: 1.3 })
  // Already filled in: the board as the group left it. Time to read it.
  .wait(2.6)
  .camera('story', { id: 'toStory', duration: 1.2 })
  .wait(0.2)
  .move('cover', { duration: 0.7, anchor: GRAB })
  .wait(0.2)
  .click('cover', { id: 'drag', press: 1.0 })
  .move('coverDrop', { at: 'drag+0.1', duration: 0.85, arc: -0.03 })
  .wait(1.8)
  .camera('wall', { id: 'toWall', duration: 1.4 })
  .label('return', 'toWall.end+3.6')
  .camera('about', { at: 'return', duration: 1.6 })
  .span('clear', 0.6, { at: 'return+0.3' })
  .move('rest', { at: 'return', duration: 0.8 })
  .build();

/** The hand is on the mouse for the drag only. */
export const CURSOR = [[script.time('toStory.end') - 0.1, script.time('drag.end') + 0.7]] as const;

export const STATIC_TIME = script.time('toWall.end') + 1;
export const REST_TIME = 0.2;

export const shots: Shots = {
  // The intro and the plan, the opening shot.
  about: { rect: { x: ABOUT.x - 20, y: ABOUT.y - 16, width: ABOUT.width + 40, height: ABOUT.height + 32 } },
  // Round 1: the prompt and the feedback card, with the section's title above.
  round1: { rect: { x: SECTION.x - 20, y: SECTION.y - 16, width: SECTION.width + 40, height: 500 } },
  // The story card and Round 2 below it.
  story: { rect: { x: STORY_CARD.x - 16, y: STORY_CARD.y - 16, width: STORY_CARD.width + 32, height: STORY_CARD.height + 32 }, scale: 1.2 },
  // The whole takeaways wall.
  wall: { rect: { x: TAKE.x - 16, y: TAKE.y - 16, width: TAKE.width + 32, height: TAKE.height + 32 } },
};

export const cursorOpacity = (t: number) => cursorShown(CURSOR, t);

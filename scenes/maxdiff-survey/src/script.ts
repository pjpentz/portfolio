import { timeline, type Point, type Rect, type Shots } from '@portfolio/demo-engine';

// World units are real UI pixels: the survey's page in a narrow window, without
// the browser around it. The window opens around the header and the welcome
// card, then grows to fit the question card, which is the tool's
// max-w-2xl, 672 px, centred under the header. At 800 px wide its sides stay
// outside the close shot at every card size, so they never show as thin bands.
export const WORLD = { width: 880, height: 920 };
/** The window at its tallest, holding the question card. */
export const PAGE: Rect = { x: 40, y: 40, width: 800, height: 840 };
/** The window's height around the welcome card: the header, the page's 32 px above the card, the card, and 96 px of page below it. */
export const SHORT = 509;
const MIDDLE = PAGE.x + PAGE.width / 2;
/** The question card, measured in the studio. */
export const CARD: Rect = { x: MIDDLE - 336, y: PAGE.y + 89, width: 672, height: 690 };
/** The question and its four rows, inside the card's padding. */
const QUESTION: Rect = { x: CARD.x + 33, y: CARD.y + 33, width: 606, height: 544 };
/** Where the hand rests at the start and end of the loop: in the welcome card, below and right of Start survey. */
export const REST: Point = { x: MIDDLE + 150, y: PAGE.y + 392 };
/** Where it goes after Next: the page beside the question card, clear of the gray Next. */
export const ASIDE: Point = { x: CARD.x + CARD.width + 20, y: PAGE.y + 360 };

/**
 * Directed from the tool's code, with no recording (Patrick, December 8, 2026):
 * the survey as a customer took it. Start on the welcome card, then one real
 * respondent's first question, picked as they picked it: Client retention/churn
 * rate as most important, Total denied claims as least. Next, and the second
 * question comes up. The answers sheet below the video lists the same person's
 * twelve answers.
 */
export const script = timeline()
  .wait(0.6)
  .move('start', { duration: 0.6, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.15)
  .click('start', { id: 'begin' })
  // Question 1 comes up at once, as in the tool, and the window grows down to fit it.
  .span('grow', 0.45, { at: 'begin.end' })
  // Then close enough to read the four metrics.
  .camera('rows', { id: 'toRows', at: 'grow.end+0.05', duration: 1.0 })
  .wait(1.6)
  .move('most-0', { duration: 0.55 })
  .wait(0.15)
  .click('most-0', { id: 'pickMost' })
  .wait(0.3)
  .move('least-2', { duration: 0.6 })
  .wait(0.15)
  .click('least-2', { id: 'pickLeast' })
  // Out to the whole card for Next, the cursor heading down to it as the camera settles.
  .camera('card', { id: 'toCard', at: 'pickLeast.end+0.35', duration: 0.9 })
  .wait(0.55)
  .move('next', { duration: 0.85 })
  .wait(0.12)
  .click('next', { id: 'advance' })
  // Off the button once it's done, so the hand doesn't sit on the next question's gray Next.
  .move('aside', { at: 'advance.end+0.35', duration: 0.8 })
  .span('hold', 1.2)
  // Back to the start: the welcome card fades in and the window shrinks to fit
  // it, the opening in reverse. Then the camera returns, the hand with it.
  .span('reset', 0.5)
  .camera('welcome', { id: 'back', duration: 1.4 })
  .move('rest', { at: 'back+0.5', duration: 0.7 })
  .span('settle', 0.3)
  .build();

export const shots: Shots = {
  // The short window, whole and centred, a little under true size.
  welcome: { rect: { x: MIDDLE - 480, y: PAGE.y + SHORT / 2 - 360, width: 960, height: 720 } },
  // The question and its four rows, a little past true size so the metrics read on a phone.
  rows: { rect: { x: QUESTION.x - 16, y: QUESTION.y - 16, width: QUESTION.width + 32, height: QUESTION.height + 32 }, scale: 1.2 },
  // The whole card, for Next and the second question.
  card: { rect: { x: CARD.x - 24, y: CARD.y - 24, width: CARD.width + 48, height: CARD.height + 48 } },
};

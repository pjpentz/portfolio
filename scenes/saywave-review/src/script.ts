import { timeline, type Point, type Shots } from '@portfolio/demo-engine';
import { getDefaultPillCenter, MOTION, reviewVideo as sample, REVIEW_WINDOW, scriptedVoice } from '@portfolio/ui-saywave';

// World units are real UI pixels. The world is the "screen" at the 896 × 672 design size.
export const WORLD = { width: 896, height: 672 };

/** Where Saywave places the pill: bottom center, 40 px above the screen's bottom edge. */
export const HOME: Point = getDefaultPillCenter({ x: 0, y: 0, ...WORLD });

/** The Mail compose window, in the background. Portfolio UI, not product UI. */
export const MAIL = { x: 128, y: 16, width: 640, height: 440 };

/** Where the cursor rests in Mail's body: the loop opens and closes here. */
export const REST: Point = { x: 0.78, y: 0.62 };

/** The Review window opens centered, where the app puts it when it has no saved position. */
export const REVIEW = {
  x: Math.round((WORLD.width - REVIEW_WINDOW.width) / 2),
  y: Math.round((WORLD.height - REVIEW_WINDOW.height) / 2),
  width: REVIEW_WINDOW.width,
  height: REVIEW_WINDOW.height,
};

/** The window-open animation, seconds. macOS's own is about this short. */
export const WINDOW_OPEN = 0.22;

const exit = MOTION.exit / 1000;

/** The ⌥ Space press that starts the recording. */
const START = 0.15;

/** The take's seed and pace, shared with the voice in state.ts. Brisk: an email he's said before. */
export const VOICE = { seed: 'saywave-review', pace: 1.25 } as const;
/** The whole email, said on the collapsed meter. The pill's meter follows it. */
export const SPEECH = { start: 0.55, text: sample.transcript } as const;
const SPEECH_END = scriptedVoice([SPEECH], VOICE).end;

const [saywave, day] = sample.corrections;
if (!saywave || !day) throw new Error('The review sample needs its two corrections');

/**
 * Directed from the product's source (no recording). Durations are relative, so
 * lengthening one pause moves everything after it. Pace follows the approved
 * GummyGrab numbers: short dwells before clicks, brisk typing.
 */
export const script = timeline()
  // The loop opens wide on Mail, caret in the body. The cursor is hidden until it's needed.
  .wait(START)
  // ⌥ Space starts the recording.
  .key('⌥Space', { id: 'start' })
  // The overlay arrives as recording goes live: collapsed Stitches in Ink & Coral.
  .span('pillIn', exit, { at: 'start+0.15' })
  // In once the pill has arrived, so the two don't move together.
  .camera('close', { at: 'pillIn.end+0.08', duration: 1.2 })
  // Patrick's keyboard shortcut, ⇧ Space, stops for review once the email is said.
  // The meter morphs into its loader.
  .wait(SPEECH_END + 0.3 - START)
  .key('⇧Space', { id: 'stopReview' })
  // The loader plays in the close shot: its 0.7 s morph, then about 0.9 s more.
  // The pill leaves there, wholly in frame, because the Review frame doesn't hold
  // the pill's home. Then the camera pulls back and Review opens once it's still.
  .span('pillOut', exit, { at: 'stopReview+1.6' })
  .camera('review', { at: 'pillOut.end+0.1', duration: 1.1 })
  .span('open', WINDOW_OPEN, { at: 'camera:review.end+0.1' })
  .wait(1.6 + exit + 0.1 + 1.1 + 0.1)
  // Edit one: drag across "say wave" and type the product's name over it.
  .move('review.sayWave', { duration: 0.7, arc: 0.04, anchor: { x: 0.02, y: 0.5 } })
  .wait(0.2)
  .click('review.sayWave', { id: 'selSay', press: 0.45 })
  .move('review.sayWave', { id: 'dragSay', at: 'selSay+0.08', duration: 0.32, arc: 0, anchor: { x: 0.99, y: 0.5 } })
  .wait(0.35)
  .type('review.editor', saywave.to, { id: 'typeSaywave', keys: [0, 0.07, 0.12, 0.2, 0.26, 0.32, 0.4] })
  .wait(0.4)
  // Edit two: the beta ships Friday (02), so the notes are due the day before.
  // Whisper can't know that; only Patrick can make this edit.
  .move('review.day', { duration: 0.55, arc: -0.04, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.25)
  .click('review.day', { id: 'day1' })
  .wait(0.12)
  .click('review.day', { id: 'day2' })
  .wait(0.4)
  .type('review.editor', day.to, { id: 'typeDay', keys: [0, 0.06, 0.13, 0.19, 0.25, 0.33, 0.39, 0.46] })
  .wait(0.45)
  // Copy. The cursor leaves before Copy's 400 ms tooltip would show.
  .move('review.copy', { duration: 0.75, arc: 0.04, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.12)
  .click('review.copy', { id: 'copy' })
  // To Mail, whose title bar shows above Review. A click raises it, on mouse down,
  // and its body keeps the caret it had.
  .move('mail.bar', { id: 'toMail', duration: 0.55, arc: -0.05, anchor: { x: 0.3, y: 0.5 } })
  .wait(0.2)
  .click('mail.bar', { id: 'raise' })
  .wait(0.35)
  // ⌘V. The text lands in one frame, unsent.
  .key('⌘V', { id: 'paste' })
  .wait(2.5)
  // Loop: the camera rises to the opening shot while the text clears and Review
  // closes behind Mail; the cursor drifts back to Mail's body.
  .label('rise')
  .camera('wide', { at: 'rise', duration: 1.6 })
  .span('clear', 0.7, { at: 'rise+0.2' })
  .move('mail.body', { id: 'home', at: 'rise', duration: 1.3, arc: 0.05, anchor: REST })
  .build();

// The close shot: the collapsed pill alone, nearly centered, starting just under
// Mail's bottom edge so no sliver of Mail shows. 260%, so the Stitches meter and
// its loader fill the card; at 200% the small pill sat in an empty desktop
// (Patrick, October 9, 2026: the videos should fill more of the card).
const closeTop = MAIL.y + MAIL.height + 8;
const close = {
  rect: { x: HOME.x - 160, y: closeTop, width: 320, height: (HOME.y - closeTop) * 2 },
  scale: 2.6,
  align: { x: 0.5, y: 0 },
};

// One set of shots at every card size. The wide shot stops at 100%.
export const shots: Shots = {
  // The whole screen: Mail, and the pill's home beneath it.
  wide: { rect: { x: 0, y: 0, ...WORLD } },
  // The pill alone, at 200%.
  close,
  // The Review window, with a margin, and Mail's title bar above it, so the edits
  // and the paste share one frame. About 112% on the 896 card, up to 125%.
  review: { rect: { x: REVIEW.x - 24, y: MAIL.y - 8, width: REVIEW.width + 48, height: REVIEW.y + REVIEW.height + 24 - (MAIL.y - 8) }, scale: 1.25 },
};

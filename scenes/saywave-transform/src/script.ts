import { timeline, type Point, type Shots } from '@portfolio/demo-engine';
import { getDefaultPillCenter, MOTION, PILL, scriptedVoice, slackVideo } from '@portfolio/ui-saywave';

// World units are real UI pixels. The world is the "screen": the Slack window,
// the caption and the pill's home, at the 896 × 672 design size.
export const WORLD = { width: 896, height: 672 };

/** Where Saywave places the pill: bottom center, 40 px above the screen's bottom edge. */
export const HOME: Point = getDefaultPillCenter({ x: 0, y: 0, ...WORLD });

/**
 * The Slack conversation window, centered, sized to its header, two messages and
 * the composer: 16 px above the messages and 48 px between them and the
 * composer. The screen's bottom band is left free for the caption and the pill.
 * Its bottom edge is where the full Slack window's was.
 */
export const WINDOW = { x: 144, y: 168, width: 608, height: 304 };

/** The caption's line box: centered between the window's bottom edge and the pill's top. */
export const CAPTION = { top: 516, height: 24 };

/** Where the cursor rests, hidden, in the message pane. It never moves. */
export const REST: Point = { x: 0.82, y: 0.5 };

/** The spoken words, as Patrick says them. The caption types them in time with the voice. */
export const SPEECH = { start: 0.9, text: slackVideo.spoken } as const;

/** The take: one scripted voice, read by the canvas and the caption. */
export const voice = scriptedVoice([SPEECH], { seed: 'saywave-transform' });

const exit = MOTION.exit / 1000;

/** Hold on the finished message before the loop resets. */
const HOLD = 2.5;

/**
 * Directed from the product's source (no recording), kept simple at Patrick's
 * call: he talks, ⌥ Space stops and inserts, and the cleaned-up message lands.
 * No cursor and no menus; Messaging is already matched to Slack.
 */
/** The ⌥Space press, which starts the recording. */
const START = 0.15;

export const script = timeline()
  // The loop opens wide on Slack, caret blinking in the composer. No cursor: it's all keyboard.
  .wait(START)
  // ⌥ Space starts the recording.
  .key('⌥Space', { id: 'start' })
  // The overlay arrives as recording goes live: expanded, Braid, Ink & Coral.
  .span('pillIn', exit, { at: 'start+0.15' })
  // In once the pill has arrived, so the two don't move together.
  .camera('close', { at: 'pillIn.end+0.08', duration: 1.2 })
  // Speech runs from SPEECH.start to voice.end. Then Patrick's shortcut, ⌥ Space,
  // stops and inserts, and the tape morphs into the Braid loader (0.7 s).
  .wait(voice.end + 0.35 - START)
  .key('⌥Space', { id: 'insert' })
  // The camera is already still on the whole conversation, so the loader plays in
  // view while Messaging runs, about 2 s, then the pill leaves and the text lands.
  .span('pillOut', exit, { at: 'insert+2.1' })
  // The text lands once the pill has gone, in one frame, like a paste.
  .span('paste', 0, { at: 'pillOut.end+0.03' })
  // Loop, the Rise: hold the result, then one slow move back to the opening shot
  // while the message and caption fade and the placeholder returns.
  .camera('wide', { at: `paste+${HOLD}`, duration: 1.6 })
  .span('clear', 0.7, { at: `paste+${HOLD + 0.1}` })
  .build();

// The composition: the conversation, the caption and the pill's home.
const TOP = WINDOW.y - 16;
const BOTTOM = HOME.y + PILL.expanded.height / 2 + 16;
/** Halfway into the gap above the composer: the composer (48 + 16 below) sits at the window's foot. */
const GAP_TOP = WINDOW.y + WINDOW.height - 16 - 48 - 24;

// One set of shots at every card size. The wide shot stops at 100%.
export const shots: Shots = {
  // Everything at true size, centered on the composition. The opening and the loop's return.
  wide: { rect: { x: 0, y: TOP - 8, width: WORLD.width, height: BOTTOM - TOP + 16 } },
  // The composer, the caption and the pill, at up to 125%, the close-up scale the
  // other Saywave videos use. Its top edge sits in the 48 px gap between Maya's
  // message and the composer, so it never slices a line of text, and it's aligned
  // there, with any spare room below. The camera stays here from the push-in to the
  // paste, so the stop, the loader and the paste read still.
  close: { rect: { x: WINDOW.x - 24, y: GAP_TOP, width: WINDOW.width + 48, height: BOTTOM - GAP_TOP }, scale: 1.25, align: { x: 0.5, y: 0 } },
};

import { timeline, type Point, type Shots } from '@portfolio/demo-engine';
import { heroVideo, MOTION, PILL, scriptedVoice } from '@portfolio/ui-saywave';

// World units are real UI pixels. The world is a plain desktop, which is the
// card itself, at the 896 × 672 design size.
export const WORLD = { width: 896, height: 672 };

/** The pill sits in the middle of the card. The hero is the pill alone. */
export const CENTER: Point = { x: WORLD.width / 2, y: WORLD.height / 2 };

const exit = MOTION.exit / 1000;

/** The take's seed. Each line sets its own pace in the sample. */
export const VOICE = { seed: 'saywave-hero' } as const;

/** Seconds of empty desktop between one take's exit and the next take's entrance. */
export const GAP = 0.15;
/** After the pill arrives, a beat before the first word, as in the highlights. */
export const LEAD_IN = 0.08;
/** After the last word, a pause before the stop, so talking doesn't tip straight into the loader. */
export const TAIL = 0.6;
/** From the stop to the pill's exit: the 0.7 s morph into the loader, then the loader plays. */
const LOADER = 1.4;

/**
 * How long each take's line lasts. Its length depends on the draws the earlier
 * lines used, not on when it starts, so a voice with the lines placed far apart
 * measures each one exactly.
 */
const FAR = 1000;
const measured = scriptedVoice(heroVideo.takes.map((take, i) => ({ start: i * FAR, text: take.spoken, pace: take.pace })), VOICE);
const SPEECH_SECONDS = heroVideo.takes.map((_, i) => {
  const words = measured.words.filter(word => word.start >= i * FAR && word.start < (i + 1) * FAR);
  return (words.at(-1)?.end ?? i * FAR) - i * FAR;
});

/**
 * Directed from the product's source, with no recording. The expanded pill takes
 * four dictations, one per visualizer. Each take is the app's own cycle: the pill
 * arrives, the tape follows the voice, recording stops, the tape morphs into the
 * style's loader, the loader plays, and the pill leaves. No cursor, no keys on
 * screen, no camera moves. The loop's seam is the empty desktop between the last
 * take and the first.
 */
function build() {
  let t = timeline().wait(GAP / 2);
  SPEECH_SECONDS.forEach((speech, i) => {
    t = t
      // The overlay arrives as recording goes live.
      .span(`in${i}`, exit)
      .label(`speak${i}`, `in${i}.end+${LEAD_IN}`)
      .wait(LEAD_IN + speech + TAIL)
      // Recording stops: review and insert dim, and the tape starts its morph into the loader.
      .span(`stop${i}`, 0)
      .wait(LOADER)
      // The pill leaves, 220 ms, as the product's exit.
      .span(`out${i}`, exit)
      .wait(i === SPEECH_SECONDS.length - 1 ? GAP / 2 : GAP);
  });
  return t.build();
}

export const script = build();

/** Where each take's line starts, in scene seconds: the voice places them here. */
export const SPEECH = heroVideo.takes.map((take, i) => ({ start: script.time(`speak${i}`), text: take.spoken, pace: take.pace }));

/**
 * The still at rest, and where a visitor's first play begins: the first take,
 * Classic, the app's plain tape, near the end of its line with the tape full.
 * A hover from here hears the last words, the pause, the stop and the loader,
 * then Braid, Pixel and Stitches in turn.
 */
export const REST_TIME = script.time('stop0') - TAIL - 0.5;

/** Seconds of talking before a take's tape has enough on it to make a still. */
const DRAWN = 0.8;

/**
 * Stretches a paused card may rest on: each take from the moment the voice has
 * drawn something on the tape until the pill starts to leave. Outside them the
 * pill is fading or gone, or its tape is nearly empty.
 */
export const REST_WINDOWS: readonly (readonly [number, number])[] = heroVideo.takes.map((_, i) => [script.time(`speak${i}`) + DRAWN, script.time(`out${i}`)] as const);

/**
 * One shot at every card size. The pill fills 64% of the card's width, up to
 * 140%. That's less than the GummyGrab popup's 70% of the height: a long, thin
 * pill reads bigger than a block at the same share. Patrick found 70% too big
 * (October 8) and 58% a little small (October 9). On the 640 home card it shows
 * at about 116%, and on the 896 project hero at 140%.
 */
const FILL = 0.64;
const MAX = 1.4;
const FRAME = { width: PILL.expanded.width / FILL, height: PILL.expanded.height / FILL };
export const shots: Shots = {
  pill: {
    rect: { x: CENTER.x - FRAME.width / 2, y: CENTER.y - FRAME.height / 2, ...FRAME },
    scale: MAX,
  },
};

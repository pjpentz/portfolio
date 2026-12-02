import { timeline, type Point, type Rect, type Shot, type Shots, type Size } from '@portfolio/demo-engine';
import { getDefaultPillCenter, MOTION, PILL, scriptedVoice, sizeForMenu, visualizersVideo } from '@portfolio/ui-saywave';

// World units are real UI pixels. The world is the "screen": a plain desktop,
// which is the card itself, at the 896 × 672 design size.
export const WORLD = { width: 896, height: 672 };

/** Where Saywave places the pill: bottom center, 40 px above the screen's bottom edge. */
export const HOME: Point = getDefaultPillCenter({ x: 0, y: 0, ...WORLD });

/**
 * The bare text field the dictation lands in, one line tall and wide enough for
 * the sentence on one line, with room to spare for a wider typeface. Portfolio
 * UI, not product UI. High enough that the 125% close shot, centered on the
 * menus, clears it on the 896 card.
 */
export const TEXT_BOX = { x: 256, y: 100, width: 384, height: 56 };

/**
 * An empty spot on the desktop, right of the Appearance panel and above the
 * pill: the click outside that closes Appearance lands here, and the cursor
 * rests here, hidden, between loops. It is in frame in every shot, so the
 * cursor never enters from an edge when it appears.
 */
export const DESKTOP_SPOT: Point = { x: 680, y: 520 };

const exit = MOTION.exit / 1000;

/** Seconds the cursor rests on each Appearance style card. */
const STYLE_DWELL = 0.8;

const [OPENING = '', ON_PIXEL = ''] = visualizersVideo.spoken;
/** The take's seed and pace: slower than the voice's default, as careful dictation is. */
export const VOICE = { seed: 'saywave-visualizers', pace: 0.7 } as const;
/** The opening run starts here, as the pill arrives. */
const OPENING_START = 0.55;
/** The opening run comes first, so a voice of that run alone ends exactly where the take's does. */
const OPENING_END = scriptedVoice([{ start: OPENING_START, text: OPENING }], VOICE).end;
/** The choice, said more slowly, the way people name a decision. */
const ON_PIXEL_PACE = 0.6;
/**
 * How long the run Pixel prints takes, so the stop can follow it. Its length
 * depends on the draws the opening run used first, not on when it starts, so a
 * take with both runs, the second placed far out, measures it exactly.
 */
const ON_PIXEL_SECONDS = scriptedVoice([{ start: 0, text: OPENING }, { start: 1000, text: ON_PIXEL, pace: ON_PIXEL_PACE }], VOICE).end - 1000;
/** The expand, slower than the app's 200 ms so it reads at 150%. */
export const EXPAND_MS = 340;

/**
 * Directed from the product's source (no recording). Durations are relative, so
 * lengthening one pause moves everything after it. Pace follows the approved
 * GummyGrab numbers except where Patrick asked otherwise: the pill alone in the
 * middle of the frame at the start, and about 0.8 s on each style card, long
 * enough for its preview to move.
 */
export const script = timeline()
  // The loop opens on the pill's home in the middle of the frame. The cursor is hidden until it moves.
  .wait(0.15)
  // ⌥ Space starts the recording.
  .key('⌥Space', { id: 'start' })
  // The overlay arrives as recording goes live: collapsed, Classic, Ink & Coral.
  .span('pillIn', exit, { at: 'start+0.15' })
  // The collapsed pill talks in the middle of the frame. The cursor sets out as
  // the words end, so its hover, which hides the meter, comes after them.
  .wait(OPENING_END - 0.3 - 0.15)
  .move('pill.more', { duration: 0.9, arc: 0.05, anchor: { x: 0.48, y: 0.55 } })
  .wait(0.3)
  .click('pill.more', { id: 'openMore' })
  // The menu opens above the pill, and the camera moves down quickly to make room
  // for it. The cursor is on the pill, so it rides along with it.
  .camera('close', { at: 'openMore.end', duration: 0.7 })
  .wait(0.75)
  .move('menu.layout', { duration: 0.5, arc: -0.04, anchor: { x: 0.3, y: 0.55 } })
  .wait(0.3)
  // Expand display: the pill grows to 352 × 48 and the meter unfolds into the tape.
  .click('menu.layout', { id: 'expand' })
  // The cursor rests where the menu was while the pill grows and the meter unfolds into the tape.
  .wait(0.7)
  .move('pill.more', { id: 'toMore', duration: 0.6, arc: 0.04, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.3)
  .click('pill.more', { id: 'openMoreExpanded' })
  .wait(0.3)
  .move('menu.appearance', { duration: 0.45, arc: -0.04, anchor: { x: 0.36, y: 0.5 } })
  .wait(0.3)
  .click('menu.appearance', { id: 'openAppearance' })
  .wait(0.35)
  // Patrick: hover each card long enough for its preview to move, about 0.8 s.
  .move('appearance.style.stitches', { duration: 0.5, arc: 0.04, anchor: { x: 0.45, y: 0.4 } })
  .wait(STYLE_DWELL)
  .move('appearance.style.braid', { duration: 0.4, arc: -0.05, anchor: { x: 0.45, y: 0.45 } })
  .wait(STYLE_DWELL)
  .move('appearance.style.pixel', { duration: 0.45, arc: 0.04, anchor: { x: 0.55, y: 0.45 } })
  .wait(STYLE_DWELL)
  .click('appearance.style.pixel', { id: 'pickPixel' })
  .wait(0.3)
  .move('appearance.color.bloom', { duration: 0.6, arc: -0.04, anchor: { x: 0.45, y: 0.55 } })
  .wait(0.3)
  .click('appearance.color.bloom', { id: 'pickCobalt' })
  .wait(0.3)
  // Click outside, on the empty desktop beside the menu. MenuPopover closes on
  // pointer down, and the Pixel tape comes back into view.
  .move('desktop', { duration: 0.55, arc: 0.04 })
  .wait(0.3)
  .click('desktop', { id: 'closeMenu' })
  // The hand leaves the mouse: the cursor fades where it is, which is also where
  // it rests for the loop. Pixel prints "the blue option." in cobalt while a pixel
  // character comes out of the write head.
  .label('printing', 'closeMenu+0.05')
  // Half a second after the words end, so the character gets a moment on the
  // tape, ⌥ Space stops and inserts, as in the transform video (Patrick, October
  // 13, 2026). Nothing shows the key and nothing hovers the pill, so the tape's
  // morph into the Pixel loader (0.7 s) plays in full, and the character walks
  // onto its parade. Then out to the field for the payoff while the loader plays.
  // Once the camera is still, the pill leaves and the text lands, as in every
  // Saywave video.
  .wait(ON_PIXEL_SECONDS + 0.5)
  .key('⌥Space', { id: 'insert' })
  .camera('wide', { at: 'insert+1.3', duration: 1.1 })
  .span('pillOut', exit, { at: 'camera:wide.end+0.3' })
  // The text lands once the pill has gone, in one frame, like a paste.
  .span('paste', 0, { at: 'pillOut.end+0.03' })
  // Loop: hold the result, then return to the pill's home while the field clears.
  // Pill state reset while hidden is editorial.
  .camera('open', { at: 'paste+2.5', duration: 1.6 })
  .span('clear', 0.7, { at: 'paste+2.6' })
  .build();

/** Seconds into the take: the voice script places each of the sample's two runs here. */
export const SPEECH = {
  /** On the collapsed meter, in the middle of the opening shot. */
  opening: { start: OPENING_START, text: OPENING },
  /** Starts as Appearance closes, so the Pixel tape prints it in cobalt. */
  onPixel: { start: script.time('printing'), text: ON_PIXEL, pace: ON_PIXEL_PACE },
} as const;

// The close shot holds the pill and the largest menu it opens (Appearance, 352 × 324),
// 8 px above the pill, with room around both. At 125%, so the open menus have air
// around them on the larger cards (Patrick, October 7: 150% felt zoomed in there).
const appearance = sizeForMenu('appearance', 'expanded', 0, true);
const menuTop = HOME.y - PILL.expanded.height / 2 - 8 - appearance.height;
const close: Shot = {
  rect: { x: HOME.x - appearance.width / 2 - 16, y: menuTop - 16, width: appearance.width + 32, height: HOME.y + PILL.expanded.height / 2 + 16 - (menuTop - 16) },
  scale: 1.25,
};

/**
 * The opening: a 4:3 frame on the pill's home, just wide enough for the full
 * pill, so the collapsed pill sits in the middle at 225% and grows to fill most
 * of the card. Patrick zoomed the small pill on purpose; on October 9 he asked
 * for the videos to fill more of the card, and at 150% it sat small in an empty
 * desktop. The move to the close shot pans down and pulls back in one go, so the
 * pill settles into its place as the menu opens.
 */
const OPEN_WIDTH = PILL.expanded.width + 32;
const open: Shot = {
  rect: { x: HOME.x - OPEN_WIDTH / 2, y: HOME.y - (OPEN_WIDTH * 3) / 8, width: OPEN_WIDTH, height: (OPEN_WIDTH * 3) / 4 },
  scale: 2.25,
};

/** Text field and pill home: the payoff at true size. */
const wide: Shot = { rect: { x: TEXT_BOX.x - 24, y: TEXT_BOX.y - 24, width: TEXT_BOX.width + 48, height: HOME.y + PILL.expanded.height / 2 + 24 - (TEXT_BOX.y - 24) } };

/**
 * The close shots never show part of the text box. Where a card has room above
 * the shot and the box would be cut, the shot slides down until the box is just
 * out of frame. Where the whole box fits, it stays. Same shots, same story, at
 * every size; only the spare room moves.
 */
function clearOf(box: Rect, shot: Shot, stage: Size, margin = 8): Shot {
  const scale = Math.min(shot.scale ?? 1, stage.width / shot.rect.width, stage.height / shot.rect.height);
  const spare = stage.height - shot.rect.height * scale;
  if (spare <= 0) return shot;
  const alignY = shot.align?.y ?? 0.5;
  const top = shot.rect.y - (spare * alignY) / scale;
  const left = shot.rect.x + shot.rect.width / 2 - stage.width / scale / 2;
  const whollyIn = top <= box.y - margin && left <= box.x && left + stage.width / scale >= box.x + box.width;
  if (whollyIn || top >= box.y + box.height) return shot;
  const y = Math.min(1, Math.max(0, ((shot.rect.y - (box.y + box.height + margin)) * scale) / spare));
  return { ...shot, align: { x: shot.align?.x ?? 0.5, y } };
}

// One set of shots at every card size. Wide stops at 100%; the close shots zoom past it.
export const shots = (stage: Size): Shots => ({
  // The pill alone, in the middle: the opening and the loop's return.
  open: clearOf(TEXT_BOX, open, stage),
  // The pill and its menus, at 125%, where the menu rows and previews still read.
  close: clearOf(TEXT_BOX, close, stage),
  wide,
});

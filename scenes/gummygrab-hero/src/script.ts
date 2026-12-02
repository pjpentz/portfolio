import { timeline, type Shots } from '@portfolio/demo-engine';
import { heroCaptures, type HeroCapture, type RememberedSettings } from '@portfolio/ui-gummygrab';

// World units are real UI pixels. The world is the card itself, at the 896 × 672
// design size, with the popup in the middle of it.
export const WORLD = { width: 896, height: 672 };

/** The popup at real size: 232 wide as in Chrome, and 332 tall with three sections. */
export const POPUP = { width: 232, height: 332 };
export const POPUP_RECT = { x: (WORLD.width - POPUP.width) / 2, y: (WORLD.height - POPUP.height) / 2, ...POPUP };

/**
 * Where the extension's toolbar button would be. Chrome hangs the popup 40px
 * below the window's top, with its right edge 17px past the button's center, so
 * the button sits just above the popup's top-right corner. It's off the card's
 * subject and never drawn; the unseen hand clicks it to open each capture.
 */
export const TOOLBAR = { x: POPUP_RECT.x + POPUP.width - 17, y: POPUP_RECT.y - 16 };

/**
 * The popup's parts rise in as it opens, top to bottom: 0.06 s in, 35 ms apart,
 * 0.25 s each. The section heading first, then the board's sections, then the
 * six parts below them: Width, Note, the three checkboxes and the buttons.
 */
export const ARRIVE = { delay: 0.06, step: 0.035, rise: 0.25 } as const;
const PARTS = 1 + (heroCaptures.captures[0]?.sections.length ?? 0) + 6;
/** Seconds from the popup showing until its last part has risen in. */
export const ASSEMBLED = ARRIVE.delay + (PARTS - 1) * ARRIVE.step + ARRIVE.rise;

/**
 * The pace of the unseen hand. Nothing on screen moves while it travels, so the
 * travel and the dwell are the pauses between one change and the next, about
 * half a second, as in Patrick's motion pieces.
 */
const PACE = {
  /** From the toolbar click's release until the popup shows: 0.27 s after the press in the split video's raw recording. */
  load: 0.2,
  /** A new board, before the first change. */
  look: 0.5,
  /** The hand travels to the next control. */
  move: 0.4,
  /** It rests on a control before clicking. */
  dwell: 0.12,
  /**
   * A section takes a quicker hand: a short reach, a tap and straight on. The
   * extension shows a section's edit and delete buttons after 250 ms of hover,
   * so the hand is on its name for less than that, coming and going.
   */
  reach: 0.3,
  tap: 0.02,
  /** It rests on a capture button a little longer, as before any shot. */
  aim: 0.3,
  /** After a click, before setting out. After a section, the hand spends it on the next control instead. */
  settle: 0.3,
  /** Between a field's click and the first key. */
  firstKey: 0.2,
  /** Backspace, held down to clear the old width. */
  repeat: 0.06,
  /** After the last key, before setting out. */
  afterTyping: 0.45,
  /** Either capture button: the popup closes 0.4 s after the click, as Visible does in the capture video. */
  close: 0.4,
  /** Back up to the toolbar on an empty card, and a beat before the next click, so the card is empty about half a second. */
  back: 0.2,
  reopen: 0.06,
} as const;

/** What a capture leaves behind for the next opening. */
export function remembered(before: RememberedSettings, capture: HeroCapture): RememberedSettings {
  const settings = { ...before.settings };
  for (const setting of capture.flips) settings[setting] = !settings[setting];
  return { width: capture.types.field === 'width' ? capture.types.text : before.width, settings, lastCapture: capture.capture };
}

const same = (a: RememberedSettings, b: RememberedSettings) =>
  a.width === b.width && a.lastCapture === b.lastCapture && (Object.keys(a.settings) as (keyof RememberedSettings['settings'])[]).every(key => a.settings[key] === b.settings[key]);

/**
 * Each capture's opening state: the shared start, then what each capture before
 * it left. The loop only closes if the last capture leaves the popup as the
 * first one finds it, so a sample that breaks that fails here.
 */
export const OPENINGS: readonly RememberedSettings[] = (() => {
  let settings: RememberedSettings = heroCaptures.start;
  const openings = heroCaptures.captures.map(capture => {
    const opening = settings;
    settings = remembered(settings, capture);
    return opening;
  });
  if (!same(settings, heroCaptures.start)) throw new Error('gummygrab-hero: the last capture must leave the popup as the first one opens it');
  return openings;
})();

/** Uneven typing, about 15 keys a second, a touch slower after a space. */
const keysFor = (text: string) => {
  let at = 0;
  return [...text].map((char, i) => {
    const offset = at;
    at += 0.065 + 0.015 * ((i * 7) % 3 - 1) + (char === ' ' ? 0.04 : 0);
    return offset;
  });
};

/**
 * Directed from the extension's own behavior, with no recording. Each capture is
 * the popup's real cycle: it opens from the toolbar with what the last capture
 * left, a section is picked, a width or a note typed, a checkbox or two flipped,
 * and a capture button pressed, which closes the popup. The hand that does it
 * is never drawn. Only the popup's own hover, focus and checked states show
 * where it is. The loop's seam is the empty card while the hand goes back to
 * the toolbar.
 */
function build() {
  // The loop's seam falls in the beat before a toolbar click, half on each side.
  let t = timeline().wait(PACE.reopen / 2);
  heroCaptures.captures.forEach((capture: HeroCapture, i) => {
    const opening = OPENINGS[i] ?? heroCaptures.start;
    // Chrome shows the popup once its page has loaded, about a quarter second after the press.
    t = t.click('extension', { id: `open${i}` }).wait(PACE.load).label(`shown${i}`).wait(PACE.look);
    // The section: in, tap, out. The settle goes on the next control's dwell.
    t = t.move(`category:${capture.pick}`, { duration: PACE.reach, anchor: { x: 0.3, y: 0.5 } }).wait(PACE.tap).click(undefined, { id: `pick${i}` });
    let carried: number = PACE.settle;
    const dwell = () => {
      const extra = carried;
      carried = 0;
      return PACE.dwell + extra;
    };

    const typing = () => {
      const { field, text } = capture.types;
      // A click past the text puts the caret at its end.
      t = t.move(field, { duration: PACE.move, anchor: { x: 0.85, y: 0.5 } }).wait(dwell()).click(undefined, { id: `field${i}` }).wait(PACE.firstKey);
      if (field === 'width') {
        [...opening.width].forEach((_, k) => { t = t.key('Backspace', { id: `clear${i}.${k}` }).wait(PACE.repeat); });
      }
      t = t.type(field, text, { id: `type${i}`, keys: keysFor(text) }).wait(PACE.afterTyping);
    };
    const flips = () => {
      capture.flips.forEach(setting => {
        t = t.move(setting, { duration: PACE.move, anchor: { x: 0.25, y: 0.55 } }).wait(dwell()).click(undefined, { id: `flip${i}.${setting}` }).wait(PACE.settle);
      });
    };
    if (capture.typeLast) {
      flips();
      typing();
    } else {
      typing();
      flips();
    }

    t = t.move(capture.capture, { duration: PACE.move, anchor: { x: 0.55, y: 0.6 } }).wait(PACE.aim).click(undefined, { id: `capture${i}` });
    t = t.wait(PACE.close).label(`close${i}`);
    // Back to the toolbar while the card is empty.
    t = t.move('extension', { duration: PACE.back }).wait(i === heroCaptures.captures.length - 1 ? PACE.reopen / 2 : PACE.reopen);
  });
  return t.build();
}

export const script = build();

/** The moodboard, second in heroCaptures. */
const STILL = 1;
/**
 * The still at rest, and where a visitor's first play begins: the moodboard
 * capture, with its note just typed and Keep window resized checked. A short
 * hover from here takes the shot, and the next board opens.
 */
export const REST_TIME = script.time(`type${STILL}.end`) + 0.3;

/**
 * Stretches a paused card may rest on: each capture from once the popup has
 * opened and built in until its capture button goes down,
 * leaving out the typing, so a card never stops on a half-typed width or note
 * or an empty card.
 */
export const REST_WINDOWS: readonly (readonly [number, number])[] = heroCaptures.captures.flatMap((_, i) => [
  [script.time(`shown${i}`) + ASSEMBLED, script.time(`field${i}`)] as const,
  [script.time(`type${i}.end`) + 0.1, script.time(`capture${i}`)] as const,
]);

/**
 * One shot at every card size, framed by the rule both heroes share: the product
 * fills 70% of the card along its longer side, up to 150%. On the 640 home card
 * the popup shows at about true size, as on the old home card in Figma, and on
 * the 896 project hero at about 140%. The Saywave pill fills less, since a long,
 * thin pill reads bigger at the same share.
 */
const FILL = 0.7;
const MAX = 1.5;
const FRAME = { width: POPUP.width / FILL, height: POPUP.height / FILL };
export const shots: Shots = {
  popup: {
    rect: { x: WORLD.width / 2 - FRAME.width / 2, y: WORLD.height / 2 - FRAME.height / 2, ...FRAME },
    scale: MAX,
  },
};

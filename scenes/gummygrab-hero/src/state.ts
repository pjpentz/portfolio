import { caretVisible, clamp01, cubicBezier, type Script } from '@portfolio/demo-engine';
import { heroCaptures, type PopupFocus, type PopupPart, type PopupProps, type PopupSetting } from '@portfolio/ui-gummygrab';
import { motionTokens } from '@portfolio/tokens';
import { ARRIVE, OPENINGS } from './script.ts';

const enter = cubicBezier(...motionTokens.easing.enter.value);
const exit = cubicBezier(...motionTokens.easing.exit.value);

/**
 * The popup grows out of the toolbar button's corner as it opens and draws back
 * into it as it closes: from 96% and back to 97%, in seconds. The Saywave
 * hero's pill grows in from 96% over the same 0.22 s.
 */
const OPEN = 0.22;
const CLOSE = 0.15;
/** The parts below the sections, top to bottom, as they rise in. */
const LATER: readonly PopupPart[] = ['width', 'note', 'includeUrl', 'keepResized', 'splitLong', 'buttons'];

/** The capture whose popup is on screen at t, opening, open or closing, or -1 while the card is empty. */
function captureAt(s: Script, t: number) {
  return heroCaptures.captures.findIndex((_, k) => s.done(`shown${k}`, t) && t < s.time(`close${k}`) + CLOSE);
}

/** How the popup sits at t while it opens or closes, or null while it's gone. */
export function presenceAt(s: Script, t: number): { opacity: number; scale: number } | null {
  const i = captureAt(s, t);
  if (i < 0) return null;
  const closing = exit(clamp01((t - s.time(`close${i}`)) / CLOSE));
  if (closing > 0) return { opacity: 1 - closing, scale: 1 - 0.03 * closing };
  const opening = enter(clamp01((t - s.time(`shown${i}`)) / OPEN));
  return { opacity: opening, scale: 0.96 + 0.04 * opening };
}

/**
 * The popup's props at time t, or null while it's gone. Derived only from the
 * timeline, as the extension behaves: focus moves on mouse down, clicks act on
 * mouse up, and the popup opens with what the last capture left behind. Hover
 * and pressed come from the unseen hand, through useDemo.
 */
export function popupAt(s: Script, t: number): Omit<PopupProps, 'hovered' | 'pressed' | 'style'> | null {
  const i = captureAt(s, t);
  const capture = heroCaptures.captures[i];
  const opening = OPENINGS[i];
  if (!capture || !opening) return null;

  const done = (id: string) => s.done(id, t);
  const down = (id: string) => s.started(id, t);
  // A checkbox this capture flips changes on the click's release.
  const checked = (setting: PopupSetting) => opening.settings[setting] !== (capture.flips.includes(setting) && done(`flip${i}.${setting}`));

  // The field being typed in. The old width loses a character per Backspace, then the new text comes in.
  const { field } = capture.types;
  const typing = down(`type${i}`);
  const clears = field === 'width' ? [...opening.width].map((_, k) => `clear${i}.${k}`) : [];
  const cleared = clears.filter(done).length;
  const typed = typing ? s.text(`type${i}`, t) : '';
  const width = field !== 'width' ? opening.width : typing ? typed : opening.width.slice(0, opening.width.length - cleared);
  const note = field === 'note' ? typed : '';

  // Focus follows the last mouse down. The popup opens with the last capture button focused, as the extension does.
  const presses: [id: string, focus: PopupFocus | undefined][] = [
    [`pick${i}`, undefined],
    [`field${i}`, field],
    ...capture.flips.map((setting): [string, PopupFocus] => [`flip${i}.${setting}`, setting]),
    [`capture${i}`, capture.capture],
  ];
  const last = presses.filter(([id]) => down(id)).sort(([a], [b]) => s.time(a) - s.time(b)).at(-1);
  const focus = last ? last[1] : opening.lastCapture;

  // The caret blinks from the click that placed it, or from the last key.
  const caretSince = typing ? s.lastKey(`type${i}`, t) : Math.max(s.time(`field${i}`), ...clears.filter(done).map(id => s.time(id)));

  // The popup builds top to bottom as it opens: the heading, each section, then the rest.
  const since = t - s.time(`shown${i}`) - ARRIVE.delay;
  const arrival = (slot: number) => clamp01((since - slot * ARRIVE.step) / ARRIVE.rise);
  const after = capture.sections.length + 1;
  return {
    sections: capture.sections,
    arrive: capture.sections.map((_, k) => arrival(k + 1)),
    assemble: Object.fromEntries(['heading', ...LATER].map((part, k) => [part, arrival(k === 0 ? 0 : after + k - 1)])),
    selectedSection: done(`pick${i}`) ? capture.pick : capture.sections[0],
    width,
    note,
    includeUrl: checked('includeUrl'),
    keepResized: checked('keepResized'),
    splitLong: checked('splitLong'),
    focus,
    caret: focus === field && caretVisible(t, caretSince),
  };
}

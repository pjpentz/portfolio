import type { PopupFocus } from './Popup.tsx';

/** The popup's three checkboxes. */
export type PopupSetting = 'includeUrl' | 'keepResized' | 'splitLong';
/** The two capture buttons. */
export type CaptureButton = Extract<PopupFocus, 'fullPage' | 'visible'>;

/** What the extension remembers between openings: the last width, the checkboxes and the last capture button. */
export type RememberedSettings = { width: string; settings: Record<PopupSetting, boolean>; lastCapture: CaptureButton };

/**
 * One capture the hero sets up, for one board. The popup opens with the board's
 * sections and its first one selected, and with whatever the last capture left
 * behind. The capture then picks a section, types a width or a note, flips a
 * checkbox or two and takes the shot, top to bottom unless `typeLast` saves the
 * typing for just before the shot.
 */
export type HeroCapture = {
  sections: readonly [string, string, string];
  pick: string;
  /** Typed over the remembered width, or into the empty note. */
  types: { field: Extract<PopupFocus, 'width' | 'note'>; text: string };
  flips: readonly PopupSetting[];
  capture: CaptureButton;
  typeLast?: boolean;
};

/**
 * The hero: the loop on the home card and atop the GummyGrab page. The popup
 * alone sets up three captures, each for a different board: the v0 site from the
 * capture and board videos, a moodboard of web styles like the old home card's,
 * and a phone feed long enough to split, as in the split video.
 *
 * The extension remembers the width, the checkboxes and the last capture button,
 * so each capture starts where the one before it ended, and the third ends where
 * the first starts. `start` is that shared state.
 */
export const heroCaptures: { start: RememberedSettings; captures: readonly HeroCapture[] } = {
  start: { width: '320', settings: { includeUrl: true, keepResized: false, splitLong: true }, lastCapture: 'fullPage' },
  captures: [
    { sections: ['Home', 'Agents', 'Pricing'], pick: 'Pricing', types: { field: 'width', text: '1440' }, flips: ['splitLong'], capture: 'fullPage' },
    { sections: ['Minimal', 'Brutal', 'Editorial'], pick: 'Brutal', types: { field: 'note', text: 'Too much?' }, flips: ['keepResized'], capture: 'visible', typeLast: true },
    { sections: ['Profile', 'Search', 'Feed'], pick: 'Feed', types: { field: 'width', text: '320' }, flips: ['keepResized', 'splitLong'], capture: 'fullPage' },
  ],
};

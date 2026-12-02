import { between, cameraEase, caretVisible, clamp01, spring, type Script, type View } from '@portfolio/demo-engine';
import type { Theme } from '@portfolio/demo-engine/react';
import type { DownloadItem } from '@portfolio/demo-kit';
import type { PopupFocus, PopupProps } from '@portfolio/ui-gummygrab';
import { PAGE_HEIGHT } from './CaptureWindow.tsx';
import type { FinderFile } from './Finder.tsx';
import type { PieceLayout } from './Figma.tsx';
import { CAPTURE, VIEWPORTS, pinchPoint } from './script.ts';

const easeOut = spring(4);

/**
 * The dark capture's real name: Patrick took it with no section selected, which
 * is his direction for this video. The light capture was saved under a section,
 * so both themes show this name; each shows its own file sizes.
 */
const NAME = 'screenshot_20261004091227468';
/** Each piece's size in bytes, by sort number 5 to 1, newest first. */
const BYTES: Record<Theme, readonly number[]> = {
  light: [1011, 321182, 527829, 573195, 655846],
  dark: [1025, 322013, 438106, 436503, 657407],
};
const ORDER = [5, 4, 3, 2, 1] as const;

/** Chrome lists the newest download first, sizes in KiB. Names wrap where Chrome's bubble wraps them. */
export const downloadItems = (theme: Theme): DownloadItem[] => BYTES[theme].map((bytes, i) => ({
  name: [`${NAME}_`, `320_${ORDER[i]}.png`],
  meta: `${bytes < 1024 ? `${bytes.toLocaleString('en-US')} B` : `${Math.round(bytes / 1024)} KB`} • Done`,
}));

/** Finder sorts by date added, truncates the middle of long names and counts kilobytes in thousands. */
export const finderFiles = (theme: Theme): FinderFile[] => BYTES[theme].map((bytes, i) => ({
  n: ORDER[i] ?? 1,
  name: `screenshot_2026…27468_320_${ORDER[i]}.png`,
  size: `${Math.max(1, Math.round(bytes / 1000))} KB`,
}));

/** Where the cursor aims on the canvas, in canvas screen pixels. */
export const SPOTS = {
  /** GummyGrab's slot, left of the GoFullPage shot, where Figma lays the dropped files out. */
  drop: { x: 505, y: 220 },
  /** Empty canvas to the right: the click that brings Figma forward. */
  canvas: { x: 812, y: 300 },
  /** Figma zooms about the pointer, so the pinch holds this point still. */
  pinch: pinchPoint(VIEWPORTS.organized, VIEWPORTS.compare),
};

/** One download indicator per piece, a beat apart. */
const PULSE = { length: 0.26, stagger: 0.09 };

/**
 * Product state at time t, derived only from the timeline. Focus moves on mouse
 * down; actions happen on mouse up. Everything resets at `offscreen`, while the
 * camera is on its way back to the popup.
 */
export function productState(s: Script, t: number, theme: Theme) {
  const done = (id: string) => s.done(id, t);
  const down = (id: string) => s.started(id, t);
  const reset = done('offscreen');
  const live = (id: string) => done(id) && !reset;

  // ---------- Popup ----------
  const popupOpen = !done('captured') || done('reopen');
  const capturing = live('capture') && !done('captured');
  // Full page was the last capture button used, so the popup opens with it focused.
  const focus: PopupFocus | undefined = reset || !down('checkSplit') || down('capture') ? 'fullPage' : 'splitLong';
  const popup: PopupProps = {
    sections: [],
    width: '320',
    splitLong: live('checkSplit'),
    focus,
    capturing: capturing ? { spin: (t - s.time('capture.end')) / 0.75 } : undefined,
  };

  // ---------- Capture window ----------
  const lastScroll = PAGE_HEIGHT - CAPTURE.viewport;
  const capture = {
    open: down('openCapture') && !done('captured'),
    opacity: s.progress('openCapture', t),
    scroll: done('lastScreen') ? lastScroll : done('screen3') ? CAPTURE.viewport * 2 : done('screen2') ? CAPTURE.viewport : 0,
  };

  // ---------- Chrome downloads ----------
  const since = t - s.time('captured');
  const pulses = ORDER.map((_, i) => easeOut(clamp01((since - i * PULSE.stagger) / PULSE.length)));
  const downloaded = live('captured');
  const downloads = {
    tint: downloaded && !done('downloadsSettle') ? 1 - s.progress('downloadsSettle', t) : 0,
    ring: downloaded && !done('downloads') ? s.progress('downloads', t) : undefined,
    // Clicking Finder takes focus from Chrome, which closes the bubble.
    bubble: downloaded && !down('select5') ? s.progress('bubble', t) : 0,
    pulses: downloaded ? pulses : [],
  };

  // ---------- Finder ----------
  const finder = {
    files: downloaded ? finderFiles(theme) : [],
    selected: !live('select5') ? [] : live('select1') ? [5, 4, 3, 2, 1] : [5],
    active: live('select5') && !live('focusFigma'),
    front: !live('focusFigma'),
  };
  const dragging = down('drag') && !done('drag');

  // ---------- Figma ----------
  const organized = live('organized');
  const pieces: PieceLayout | undefined = organized ? 'stacked' : live('drag') ? 'grid' : undefined;
  const zoom = s.progress('zoomIn', t, cameraEase);
  const viewport: View = !organized ? VIEWPORTS.before : zoom > 0 && !reset ? between(VIEWPORTS.organized, VIEWPORTS.compare, zoom) : VIEWPORTS.organized;
  const toastIn = s.progress('toast', t);
  const toastLength = s.time('toast.end') - s.time('toast');
  const figma = {
    // Figma is in the background until the canvas click brings it forward.
    active: live('focusFigma'),
    viewport,
    pieces,
    selected: pieces !== undefined,
    dropping: dragging,
    toast: organized && toastIn > 0 && toastIn < 1 ? Math.min(1, (toastIn * toastLength) / 0.15, ((1 - toastIn) * toastLength) / 0.25) : 0,
    actions: live('quickActions') && !done('runPlugin')
      ? { opacity: s.progress('openActions', t), caret: caretVisible(t, s.time('quickActions')) }
      : undefined,
  };

  return { popupOpen, popup, capture, downloads, finder, dragging, figma };
}

export type ProductState = ReturnType<typeof productState>;

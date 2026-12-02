import { cameraEase, caretVisible, clamp01, spring, type Script } from '@portfolio/demo-engine';
import { phq9Note, type MeasureResultPageProps, type NoteDrawerProps } from '@portfolio/ui-simplepractice';
import { TABLE_SCROLL } from './script.ts';

const easeOut = spring(4);
const easeIn = (x: number) => x * x;

/**
 * One page fading out as another rises 8px into its place, from a 0..1 switch:
 * the old page is gone by 40%, the new one arrives from 20% on.
 */
function swap(p: number) {
  return { out: 1 - clamp01(p / 0.4), in: easeOut(clamp01((p - 0.2) / 0.8)), lift: 8 * (1 - easeOut(p)) };
}

/**
 * The chart at time t, derived only from the timeline. Navigation acts on
 * mouse up; pages swap with a short fade while the app frame stays put.
 */
export function productState(s: Script, t: number) {
  const done = (id: string) => s.done(id, t);
  const opening = swap(s.progress('pageIn', t));
  const closing = swap(s.progress('pageOut', t));
  const results = done('openResult') ? (done('goBack') ? closing.out : opening.in) : 0;
  const overview = done('openResult') ? (done('goBack') ? closing.in : opening.out) : 1;
  const lift = done('goBack') ? 0 : opening.lift;

  const page: Omit<MeasureResultPageProps, 'result' | 'hovered' | 'pressed'> = {
    scroll: TABLE_SCROLL * (s.progress('scrollDown', t, cameraEase) - s.progress('scrollUp', t, cameraEase)),
    // The gauge sweeps out on load, settling like the product's charts.
    gauge: s.progress('gauge', t, spring(5)),
    // Saved: the note opens its space at the top of the page and fades in.
    saved: done('saveNote') ? { note: phq9Note, reveal: s.progress('noteIn', t, easeOut) } : undefined,
  };

  // The Add note flyout focuses its editor as it opens.
  const focused = done('openNote') && !done('saveNote');
  const note: Omit<NoteDrawerProps, 'hovered' | 'pressed'> = {
    progress: s.progress('noteOpen', t, easeOut) - s.progress('noteClose', t, easeIn),
    text: s.text('typeNote', t),
    focused,
    caret: focused && caretVisible(t, s.started('typeNote', t) ? s.lastKey('typeNote', t) : s.time('openNote.end')),
  };

  return {
    results,
    overview,
    /** The results page rises into place under its header. */
    lift: results < 1 ? lift : 0,
    overviewLift: done('goBack') ? closing.lift : 0,
    page,
    note,
    toast: s.progress('toastIn', t, easeOut) - s.progress('toastOut', t),
    // The drawer arrives decelerating and leaves accelerating.
    guide: s.progress('guideIn', t, easeOut) - s.progress('guideOut', t, easeIn),
  };
}

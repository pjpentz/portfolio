import { caretVisible, mix, spring, type Script } from '@portfolio/demo-engine';
import type { PopupFocus, PopupProps } from '@portfolio/ui-gummygrab';
import { BROWSER } from './script.ts';

const easeOut = spring(4);

/** Chrome's recent values for the width field, as recorded. */
const RECENT_WIDTHS: readonly number[] = [1440, 320, 768, 1024, 1920];

/**
 * Product state at time t, derived only from the timeline. Mirrors the
 * extension's behavior: focus moves on mouse down, clicks act on mouse up.
 */
export function productState(s: Script, t: number) {
  const done = (id: string) => s.done(id, t);
  const down = (id: string) => s.started(id, t);
  // After the toolbar click at the end, the popup reopens in its opening state.
  const fresh = done('reopen') || !down('addSection');
  const popupOpen = !down('restore') || done('reopen');

  const homeRow = !fresh && done('addSection');
  const editingHome = homeRow && !done('commitHome');
  // Visible was the last capture button used, so the popup opens with it focused.
  const focus: PopupFocus | undefined =
    fresh || down('capture') ? 'visible'
    : down('checkUrl') ? 'includeUrl'
    : down('focusNote') ? 'note'
    : down('openWidth') ? 'width'
    : undefined;
  // The caret blinks from the last keystroke, or from the click that placed it.
  const caretSince =
    editingHome ? s.lastKey('typeHome', t)
    : focus === 'width' ? s.time(done('pick1440') ? 'pick1440.end' : 'openWidth')
    : focus === 'note' ? s.lastKey('typeNote', t)
    : undefined;

  const popup: PopupProps = {
    sections: homeRow ? ['Home', 'Agents', 'Pricing'] : ['Agents', 'Pricing'],
    selectedSection: homeRow ? 'Home' : 'Agents',
    editing: editingHome ? { index: 0, text: s.text('typeHome', t) } : undefined,
    // The new row opens and pushes the popup down.
    opening: homeRow ? { index: 0, progress: s.progress('addRow', t, easeOut) } : undefined,
    width: !fresh && done('pick1440') ? '1440' : '',
    recentWidths: !fresh && done('openWidth') && !done('pick1440') ? RECENT_WIDTHS : undefined,
    note: fresh ? '' : s.text('typeNote', t),
    includeUrl: !fresh && done('checkUrl'),
    focus,
    caret: caretSince !== undefined && caretVisible(t, caretSince),
  };

  const resize = s.progress('narrow', t) - s.progress('restore', t);
  // Chrome's indicator decelerates into the toolbar.
  const pulse = (id: string) => ({ progress: s.progress(id, t, easeOut) });

  return {
    popupOpen,
    popup,
    browserWidth: mix(BROWSER.width, BROWSER.captureWidth, resize),
    downloading: down('restore') && !done('pulseSvg'),
    downloadsActive: down('restore') && !done('downloadsSettle'),
    downloadsSettle: s.progress('downloadsSettle', t),
    bubble: down('bubble') && !down('dismiss') ? s.progress('bubble', t) : 0,
    pulses: [pulse('pulsePng'), pulse('pulseSvg')],
  };
}

export type ProductState = ReturnType<typeof productState>;

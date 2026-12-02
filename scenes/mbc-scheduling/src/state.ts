import { spring, type Script } from '@portfolio/demo-engine';
import { FREQUENCIES, optionTarget, type Frequency, type ShareModalProps } from '@portfolio/ui-simplepractice';

const easeOut = spring(4);
const easeIn = (x: number) => x * x;

/**
 * The chart and its share flow at time t, derived only from the timeline. Focus
 * moves on mouse down and actions land on mouse up, as in the product.
 */
export function productState(s: Script, t: number, hovered: (target: string) => boolean) {
  const done = (id: string) => s.done(id, t);
  const step: ShareModalProps['step'] = done('toReview') ? 3 : done('toEmail') ? 2 : 1;
  const moving = s.active('stepReview', t) ? 'stepReview' : s.active('stepEmail', t) ? 'stepEmail' : undefined;
  const frequency: Frequency = done('pickFrequency') ? 'Before every appointment' : 'Once';
  const menuOpen = done('openFrequency') && !done('pickFrequency');

  const share: Omit<ShareModalProps, 'client' | 'lists' | 'hovered' | 'pressed'> = {
    step,
    fromStep: moving === 'stepReview' ? 2 : moving === 'stepEmail' ? 1 : undefined,
    stepProgress: moving ? s.progress(moving, t, easeOut) : 1,
    measures: {
      'PHQ-9': {
        checked: done('checkPhq9'),
        frequency,
        check: s.progress('checkIn', t, easeOut),
        helper: s.progress('helperIn', t, easeOut),
        // Gray from when the cursor reaches the row until an option is picked. The
        // engine's hover follows one target at a time, and the open menu takes it,
        // so the row would otherwise lose its gray over the select and the menu.
        // The gray clears at the pick, so it doesn't grow with the row as the
        // helper line opens (Patrick, October 9, 2026).
        active: done('toPhq9') && !done('pickFrequency'),
      },
    },
    // Like a native popup menu, the option under the pointer highlights.
    menu: menuOpen ? { measure: 'PHQ-9', highlighted: FREQUENCIES.find(option => hovered(optionTarget(option))) } : undefined,
    focusedSelect: s.started('openFrequency', t) && !done('pickFrequency') ? 'PHQ-9' : undefined,
    firstShare: '04/04/2023',
  };

  return {
    /**
     * Row hovers stay off from the pick until the pointer sets out for Continue.
     * The menu closes under the pointer and the helper line moves the rows, so
     * otherwise the gray hops from row to row.
     */
    rowHoverOff: done('pickFrequency') && !s.started('toContinue', t),
    shareOpen: done('openShare') && !done('shareOut'),
    // Slides up from below the window, 0.3s ease-out, and back down, accelerating.
    shareRise: s.progress('shareIn', t, easeOut) - s.progress('shareOut', t, easeIn),
    share,
    saving: s.started('saving', t) && !done('savingOut') ? Math.min(1, (t - s.time('saving')) / 0.15) - s.progress('savingOut', t) : 0,
    toast: s.progress('toastIn', t, easeOut) - s.progress('toastOut', t),
  };
}

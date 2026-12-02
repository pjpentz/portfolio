import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A panel opened from a button, such as the site menu's: focus moves into
 * the panel, Tab and Shift+Tab stay inside it, and Escape or a click outside it
 * closes it. Escape, and a close from inside, hand focus back to the button; a
 * click elsewhere leaves focus where the visitor put it. An Escape something
 * inside already used, as a tooltip's, doesn't close it: the panel listens on the
 * window, after the document, where those listen.
 */
export function useSurface({ open, onClose, panel, trigger }: {
  open: boolean;
  onClose: () => void;
  panel: RefObject<HTMLElement | null>;
  trigger: RefObject<HTMLElement | null>;
}) {
  useEffect(() => {
    if (!open) return;
    const box = panel.current;
    if (!box) return;
    const items = () => [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null || el === document.activeElement);
    const first = box.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0] ?? box;
    first.focus({ preventScroll: true });

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
        trigger.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'Tab') return;
      const list = items();
      const head = list[0], tail = list[list.length - 1];
      if (!head || !tail) return;
      const at = document.activeElement;
      if (event.shiftKey && (at === head || !box.contains(at))) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && (at === tail || !box.contains(at))) {
        event.preventDefault();
        head.focus();
      }
    };
    // A press outside closes it on release, and only where it began, so a press held,
    // dragged into the panel or taken over by the browser leaves it open.
    const outside = (target: EventTarget | null) =>
      target instanceof Node && !box.contains(target) && !trigger.current?.contains(target);
    let pressed: EventTarget | null = null;
    const press = (event: PointerEvent) => { pressed = outside(event.target) ? event.target : null; };
    const release = (event: MouseEvent) => {
      if (pressed && event.target === pressed) onClose();
      pressed = null;
    };
    window.addEventListener('keydown', key);
    document.addEventListener('pointerdown', press);
    document.addEventListener('click', release);
    return () => {
      window.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('click', release);
      // Closed from inside, focus would fall to the page as the panel hides; it goes
      // back to the button. A click on another control keeps its focus.
      const at = document.activeElement;
      if (!at || at === document.body || box.contains(at)) trigger.current?.focus({ preventScroll: true });
    };
  }, [open, onClose, panel, trigger]);
}

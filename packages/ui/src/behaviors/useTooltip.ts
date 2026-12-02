import { useEffect, useState, type FocusEvent, type FocusEventHandler, type PointerEvent, type PointerEventHandler } from 'react';

type TriggerHandlers<T extends HTMLElement> = {
  onPointerEnter?: PointerEventHandler<T>;
  onPointerLeave?: PointerEventHandler<T>;
  onFocus?: FocusEventHandler<T>;
  onBlur?: FocusEventHandler<T>;
};

/**
 * When to show a Tooltip: while a mouse hovers the control or keyboard focus
 * is on it. Touch never opens one, so the control's own accessible name must
 * stand alone. Escape dismisses it until the pointer or focus leaves, and is
 * consumed so it doesn't also close something underneath.
 */
export function useTooltip() {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hovered || focused) && !dismissed;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setDismissed(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!hovered && !focused) setDismissed(false);
  }, [hovered, focused]);

  /** The trigger's handlers, run after any the caller passed. */
  function triggerProps<T extends HTMLElement>(own: TriggerHandlers<T> = {}): Required<TriggerHandlers<T>> {
    return {
      onPointerEnter: (event: PointerEvent<T>) => {
        own.onPointerEnter?.(event);
        if (event.pointerType === 'mouse') setHovered(true);
      },
      onPointerLeave: (event: PointerEvent<T>) => {
        own.onPointerLeave?.(event);
        setHovered(false);
      },
      // Only keyboard focus: a mouse click or a tap also focuses the control.
      onFocus: (event: FocusEvent<T>) => {
        own.onFocus?.(event);
        setFocused(event.currentTarget.matches(':focus-visible'));
      },
      onBlur: (event: FocusEvent<T>) => {
        own.onBlur?.(event);
        setFocused(false);
      },
    };
  }

  return { open, triggerProps };
}

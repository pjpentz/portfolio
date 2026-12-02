import { useRef, type KeyboardEvent } from 'react';

/**
 * Keyboard behavior for a radio group built from buttons, as the ARIA pattern
 * has it: the checked option is the group's one Tab stop, the arrow keys move
 * to the next or previous option and check it (wrapping at the ends), and Home
 * and End jump to the first and last. Returns each option's props by index.
 * The site menu's segmented controls and the studio's switches share it.
 */
export function useRadioGroup<T extends string>(values: readonly T[], value: T, onChange: (value: T) => void) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const stop = values.includes(value) ? value : values[0];
  return (index: number) => ({
    ref: (element: HTMLButtonElement | null) => { buttons.current[index] = element; },
    role: 'radio' as const,
    'aria-checked': values[index] === value,
    tabIndex: values[index] === stop ? 0 : -1,
    onClick: () => { const option = values[index]; if (option !== undefined) onChange(option); },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const last = values.length - 1;
      const next = event.key === 'Home' ? 0
        : event.key === 'End' ? last
        : event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
        : undefined;
      const option = next === undefined ? undefined : values[next];
      if (next === undefined || option === undefined) return;
      event.preventDefault();
      onChange(option);
      buttons.current[next]?.focus();
    },
  });
}

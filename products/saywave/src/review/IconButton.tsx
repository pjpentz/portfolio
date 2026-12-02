import { target } from '@portfolio/demo-engine/react';
import type { ReactNode } from 'react';
import { at, tailwindEase, tween, type Tween } from '../motion.ts';

/** Where Tooltip puts its label (components/ui/Tooltip.tsx, SIDE_POSITION). */
const SIDE_POSITION = {
  top: 'bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2',
  bottom: 'top-[calc(100%+8px)] left-1/2 -translate-x-1/2',
  left: 'right-[calc(100%+8px)] top-1/2 -translate-y-1/2',
  right: 'left-[calc(100%+8px)] top-1/2 -translate-y-1/2',
} as const;

export type IconButtonProps = {
  /** Cursor target name. */
  name: string;
  className?: string;
  children: ReactNode;
  /** Hover: bg-secondary-1, over 150 ms (transition-colors). */
  hover?: Tween;
  /** Mouse held: bg-secondary-2. */
  pressed?: boolean;
  /** The label Tooltip shows after a 400 ms hover, and where. Omit for none. */
  tooltip?: { label: string; side?: keyof typeof SIDE_POSITION; shown: Tween };
};

/**
 * Saywave's IconButton (components/ui/IconButton.tsx), props-only: a small
 * square icon button, with its optional Tooltip. The button is a span, and the
 * color and tooltip fades come from time. Classes and markup are the app's.
 */
export function IconButton({ name, className = '', children, hover = at(false), pressed = false, tooltip }: IconButtonProps) {
  const p = tween(hover, 150, tailwindEase);
  const backgroundColor = pressed ? 'rgb(var(--color-secondary-2))' : p > 0 ? `rgb(var(--color-secondary-1) / ${p})` : undefined;
  const button = (
    <span
      className={`w-7 h-7 rounded-lg text-text-icon-3 transition-colors flex items-center justify-center
        hover:bg-secondary-1 active:bg-secondary-2
        ${className}`}
      style={{ backgroundColor }}
      {...target(name, 'pointingHand')}
    >
      {children}
    </span>
  );
  if (!tooltip) return button;
  return (
    <span className="relative flex">
      {button}
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-primary-1 px-2 py-1 text-[11px] font-normal leading-4 text-text-icon-1 shadow-lg transition-opacity duration-[120ms] ${SIDE_POSITION[tooltip.side ?? 'top']}`}
        style={{ opacity: tween(tooltip.shown, 120, tailwindEase) }}
      >
        {tooltip.label}
      </span>
    </span>
  );
}

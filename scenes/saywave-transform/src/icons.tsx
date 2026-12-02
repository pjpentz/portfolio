import type { SVGProps } from 'react';

/**
 * Scene-only line icons for the Slack window: plain strokes on a 24 px grid,
 * filled with currentColor. They stand for Slack's navigation without copying
 * its artwork. Nothing here is a brand mark.
 */
const PATHS = {
  plus: 'M12 5v14 M5 12h14',
  hash: 'M5 9h15 M4 15h15 M10 3 8 21 M16 3l-2 18',
  chevron: 'm6 9 6 6 6-6',
  /** Slack's send arrow. */
  send: 'M3.5 11 20.5 3.5 13 20.5l-2.3-7.2z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, strokeWidth = 1.75, fill, ...rest }: { name: IconName; size?: number; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ?? 'none'} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={PATHS[name]} />
    </svg>
  );
}

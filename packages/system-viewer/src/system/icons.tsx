import type { ReactNode } from 'react';

/** 16px outline icons at the icon stroke token, drawn in currentColor. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="ds-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" style={{ strokeWidth: 'var(--stroke-icon)' }} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const SunIcon = () => (
  <Icon>
    <circle cx="8" cy="8" r="3" />
    <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
  </Icon>
);
export const MoonIcon = () => (
  <Icon><path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" /></Icon>
);
/** Table view: rows under a header. */
export const TableIcon = () => (
  <Icon><rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M2 6.5h12M2 10h12M6.5 6.5v7" /></Icon>
);
/** Card view: a grid of tiles. */
export const CardsIcon = () => (
  <Icon><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /></Icon>
);
/** The section links on phones. */
export const MenuIcon = () => (
  <Icon><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" /></Icon>
);
export const CheckIcon = () => (
  <Icon><path d="m3.5 8.5 3 3 6-7" /></Icon>
);
export const CloseIcon = () => (
  <Icon><path d="m4 4 8 8M12 4l-8 8" /></Icon>
);
export const CopyIcon = () => (
  <Icon><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></Icon>
);
export const ExternalIcon = () => (
  <Icon><path d="M6 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V10M9.5 2.5h4v4M13.5 2.5 7.5 8.5" /></Icon>
);
export const StarIcon = () => (
  <Icon><path d="m8 2 1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5L8 2Z" /></Icon>
);

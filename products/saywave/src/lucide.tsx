/**
 * The lucide-react icons the overlay, the Review window and the onboarding window import (lucide-react
 * 1.33.0, ISC license), inlined because product packages take no runtime
 * dependency besides React. Paths and default attributes are lucide's own.
 */
import type { FC, ReactNode } from 'react';

type LucideProps = { size?: number; strokeWidth?: number; absoluteStrokeWidth?: boolean; className?: string };

const lucide = (name: string, children: ReactNode): FC<LucideProps> =>
  function LucideIcon({ size = 24, strokeWidth = 2, absoluteStrokeWidth = false, className }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={absoluteStrokeWidth ? (strokeWidth * 24) / size : strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={['lucide', `lucide-${name}`, className].filter(Boolean).join(' ')}
        aria-hidden="true"
      >
        {children}
      </svg>
    );
  };

export const Settings = lucide('settings', <>
  <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
  <circle cx="12" cy="12" r="3" />
</>);

export const ArrowLeft = lucide('arrow-left', <>
  <path d="m12 19-7-7 7-7" />
  <path d="M19 12H5" />
</>);

export const Check = lucide('check', <path d="M20 6 9 17l-5-5" />);

export const Bold = lucide('bold', <path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />);

export const Italic = lucide('italic', <>
  <line x1="19" x2="10" y1="4" y2="4" />
  <line x1="14" x2="5" y1="20" y2="20" />
  <line x1="15" x2="9" y1="4" y2="20" />
</>);

export const Link = lucide('link', <>
  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
</>);

export const List = lucide('list', <>
  <path d="M3 5h.01" />
  <path d="M3 12h.01" />
  <path d="M3 19h.01" />
  <path d="M8 5h13" />
  <path d="M8 12h13" />
  <path d="M8 19h13" />
</>);

export const Copy = lucide('copy', <>
  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
</>);

export const Mic = lucide('mic', <>
  <path d="M12 19v3" />
  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
  <rect x="9" y="2" width="6" height="13" rx="3" />
</>);

export const PersonStanding = lucide('person-standing', <>
  <circle cx="12" cy="5" r="1" />
  <path d="m9 20 3-6 3 6" />
  <path d="m6 8 6 2 6-2" />
  <path d="M12 10v4" />
</>);

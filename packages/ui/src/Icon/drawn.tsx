import type { ReactNode } from 'react';
import { cx } from '../cx.ts';
import './icon.css';

/**
 * Icons drawn in code in the Figma set's line (16 × 16, a 1.25 px stroke, round caps
 * and joins), for the site menu, until they're drawn in Figma. Then they come back
 * into paths.ts as the others do.
 */
function Drawn({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg className={cx('icon', className)} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

/** The menu: three lines. */
export function MenuIcon({ className }: { className?: string }) {
  return (
    <Drawn className={className}>
      <path d="M2.625 4h10.75M2.625 8h10.75M2.625 12h10.75" />
    </Drawn>
  );
}

/** Close: a cross. */
export function CloseIcon({ className }: { className?: string }) {
  return (
    <Drawn className={className}>
      <path d="M3.75 3.75l8.5 8.5M12.25 3.75l-8.5 8.5" />
    </Drawn>
  );
}

/** A document, for the resume: a page with its corner folded. */
export function FileIcon({ className }: { className?: string }) {
  return (
    <Drawn className={className}>
      <path d="M9.25 1.75H4.5A1.25 1.25 0 0 0 3.25 3v10a1.25 1.25 0 0 0 1.25 1.25h7a1.25 1.25 0 0 0 1.25-1.25V5.25Z" />
      <path d="M9.25 1.75v3.5h3.5M5.75 8.5h4.5M5.75 11h3" />
    </Drawn>
  );
}

/** The system's theme: a circle, half filled. */
export function SystemIcon({ className }: { className?: string }) {
  return (
    <Drawn className={className}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 2.25a5.75 5.75 0 0 1 0 11.5Z" fill="currentColor" stroke="none" />
    </Drawn>
  );
}

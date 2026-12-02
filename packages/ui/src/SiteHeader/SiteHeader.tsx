import type { ReactNode } from 'react';
import { Action } from '../behaviors/Action.tsx';
import { useChrome } from '../behaviors/useChrome.ts';
import { FileIcon } from '../Icon/drawn.tsx';
import { Link } from '../Link/Link.tsx';
import '../behaviors/touch-target.css';
import './site-header.css';

export type SiteHeaderProps = {
  /** The resume page. */
  resumeHref: string;
  linkedinHref: string;
  /** The menu (SiteMenu), which takes Resume's and LinkedIn's place below 1024 px. */
  menu?: ReactNode;
  homeHref?: string;
};

/**
 * The top bar of every page: the wordmark home link, the Resume and LinkedIn
 * links, and below 1024 px the menu in their place. At the top of the page it
 * sits on the page with nothing behind it. Reading down, it slides away so the work has the screen;
 * scrolling up brings it back, frosted over the work (useChrome). Keyboard focus
 * always brings it back.
 */
export function SiteHeader({ resumeHref, linkedinHref, menu, homeHref = '/' }: SiteHeaderProps) {
  const { top, shown } = useChrome();
  return (
    <header className="site-header" data-top={top || undefined} data-away={!shown || undefined}>
      <Action href={homeHref} className="site-header-logo type-logo touch-target" aria-label="pj.pentz, home">pj.pentz</Action>
      <div className="site-header-actions">
        <Link href={resumeHref} art={<FileIcon />} label="Resume" />
        <Link href={linkedinHref} icon="linkedin" label="LinkedIn" newTab />
      </div>
      {menu && <div className="site-header-menu">{menu}</div>}
    </header>
  );
}

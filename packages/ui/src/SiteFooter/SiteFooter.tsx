import type { IconName } from '../Icon/paths.ts';
import { IconButton } from '../IconButton/IconButton.tsx';
import './site-footer.css';

export type SiteFooterProps = {
  credit: string;
  /** IconButtons in order. The label is both the accessible name and the tooltip. */
  links: { icon: IconName; label: string; href: string }[];
};

/**
 * The page footer, centered after main: a muted credit, then a row of IconButtons
 * when there are any. Every link opens in a new tab: each leads away from the
 * portfolio, to the code, the Figma file or the design system, which reads as a
 * site of its own (Patrick, October 12, 2026).
 */
export function SiteFooter({ credit, links }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <p className="site-footer-credit type-mono-md">{credit}</p>
      {/* role="list" keeps the list in Safari's accessibility tree without bullets. */}
      {links.length > 0 && (
        <ul className="site-footer-links" role="list">
          {links.map(link => (
            <li key={link.href}>
              <IconButton href={link.href} icon={link.icon} label={link.label} newTab />
            </li>
          ))}
        </ul>
      )}
    </footer>
  );
}

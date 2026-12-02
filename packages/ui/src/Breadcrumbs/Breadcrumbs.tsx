import { Action } from '../behaviors/Action.tsx';
import '../behaviors/touch-target.css';
import './breadcrumbs.css';

export type BreadcrumbsProps = {
  /** The pages above this one, from Home down, each a link. */
  trail: { label: string; href: string }[];
  /** The current page, marked aria-current. */
  current: string;
};

/**
 * The trail from Home to the current page: each page above it a link, then the
 * current page. Only the links take focus. Each separator sits inside its
 * link's list item and is hidden from screen readers, so the list is one item
 * per page and a wrapped trail breaks after a slash, never before one.
 */
export function Breadcrumbs({ trail, current }: BreadcrumbsProps) {
  return (
    <nav className="breadcrumbs type-label-sm" aria-label="Breadcrumb">
      <ol>
        {trail.map(link => (
          <li key={`${link.label} ${link.href}`}>
            <Action href={link.href} className="breadcrumbs-link touch-target">{link.label}</Action>
            <span className="breadcrumbs-separator" aria-hidden="true">/</span>
          </li>
        ))}
        <li><span className="breadcrumbs-current" aria-current="page">{current}</span></li>
      </ol>
    </nav>
  );
}

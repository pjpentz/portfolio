import type { MouseEvent } from 'react';
import { Action } from '../behaviors/Action.tsx';
import { cx } from '../cx.ts';
import '../behaviors/visually-hidden.css';
import './project-navigation-link.css';

export type ProjectNavigationLinkProps = {
  href: string;
  /** "Previous project", "Next project" or "All work". The arrow is added and hidden from screen readers. */
  label: string;
  /** Names the destination. */
  title: string;
  /** A shorter name shown on phones, where the full one would wrap. There the link's name leads with it, then `title`. */
  shortTitle?: string;
  direction: 'previous' | 'next';
  /** True when the destination is the neighboring project, which adds rel="prev" or rel="next". */
  adjacent?: boolean;
  /** Up a level, such as back to all work at either end of the list: an up arrow instead of a sideways one, so it never reads as another project. */
  up?: boolean;
};

/** One side of the project navigation: a label over the destination's name, one link. */
export function ProjectNavigationLink({ href, label, title, shortTitle, direction, adjacent = true, up = false }: ProjectNavigationLinkProps) {
  const previous = direction === 'previous';
  const arrow = up ? '↑' : previous ? '←' : '→';
  return (
    <Action href={href} rel={adjacent && !up ? (previous ? 'prev' : 'next') : undefined} className={cx('project-navigation-link', `is-${direction}`)} onClick={event => turnPage(event, up ? 'up' : direction)}>
      <span className="project-navigation-link-label type-label-md">
        {previous && <span aria-hidden="true">{arrow} </span>}
        {label}
        {!previous && <span aria-hidden="true"> {arrow}</span>}
      </span>{' '}
      <span className="project-navigation-link-title type-body-lg">
        {shortTitle ? (
          <>
            <span className="project-navigation-link-full">{title}</span>
            <span className="project-navigation-link-short">{shortTitle}<span className="visually-hidden">, {title}</span></span>
          </>
        ) : title}
      </span>
    </Action>
  );
}

/**
 * Stepping to the previous or next project, or up to all work: the root takes
 * the arrow's direction, so the page change moves the way the arrow points (the
 * site's page-turn styles). Only a plain click navigates in place; a click that
 * opens a new tab leaves it off. The site clears the flag once the new page has
 * settled.
 */
function turnPage(event: MouseEvent<HTMLElement>, direction: 'previous' | 'next' | 'up') {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  document.documentElement.dataset.pageTurn = direction;
}

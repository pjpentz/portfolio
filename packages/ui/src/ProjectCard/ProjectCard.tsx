import { useId, type MouseEvent, type ReactNode } from 'react';
import { Action } from '../behaviors/Action.tsx';
import { onScreen } from '../behaviors/onScreen.ts';
import { Icon } from '../Icon/Icon.tsx';
import type { IconName } from '../Icon/paths.ts';
import { MediaFrame } from '../MediaFrame/MediaFrame.tsx';
import './project-card.css';

export type ProjectCardProps = {
  href: string;
  /** The project's name: the link's accessible name, and the title under the card. */
  label: string;
  /** A still or a decorative DemoPlayer. Never playback controls: the whole card is one link. */
  media?: ReactNode;
  /** What the 4:3 frame will hold, until media exists. */
  placeholder?: string;
  /** A short line under the name, such as the role and year. The link reads it as its description. */
  info?: string;
  /** The year on the name's line, at the right edge. The link reads it as its description too. */
  date?: string;
  /** null leaves out the arrow that comes in on hover (Figma: Show icon off). */
  icon?: IconName | null;
};

/**
 * One project link around a 4:3 media card, with the project's name under it and
 * a short line of info under that, at every size, so a card is never an unnamed
 * video. The name takes the body type of About and Experience; the info is
 * metadata, in the mono of Experience's dates and the project page's details. Hover and
 * keyboard focus lift the hero a little and bring in an up-right arrow beside the
 * name; touch has no hover, so there the arrow never shows. A press dips the card,
 * and it stays dipped while the project's page loads.
 * One focus stop, one name.
 */
export function ProjectCard({ href, label, media, placeholder, info, date, icon = 'arrow-up-right' }: ProjectCardProps) {
  const infoId = useId();
  const dateId = useId();
  const described = [info && infoId, date && dateId].filter(Boolean).join(' ') || undefined;
  return (
    <Action href={href} aria-label={label} aria-describedby={described} className="project-card" onClick={growIntoHero}>
      <MediaFrame placeholder={placeholder} className="project-card-media">{media}</MediaFrame>
      <span className="project-card-text">
        <span className="project-card-name type-body-lg" aria-hidden="true">
          {label}
          {icon && <Icon name={icon} />}
        </span>
        {date && <span id={dateId} className="project-card-date type-mono-sm">{date}</span>}
        {info && <span id={infoId} className="project-card-info type-mono-sm">{info}</span>}
      </span>
    </Action>
  );
}

/**
 * Opening a card: its media frame takes the project hero's transition name, so
 * the page change grows the card into the hero (ProjectHero names its frame the
 * same), however long the page takes to load. Only a plain click navigates in
 * place; a click that opens a new tab leaves the name off. Two elements may
 * never share a name, so any other card that kept one, after a change that
 * never happened, loses it. The site clears the root's flag once the new page
 * has settled.
 */
function growIntoHero(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const frame = event.currentTarget.querySelector<HTMLElement>('.project-card-media');
  if (!frame) return;
  document.querySelectorAll<HTMLElement>('.project-card-media').forEach(other => { other.style.viewTransitionName = ''; });
  frame.style.viewTransitionName = 'project-hero';
  // The card and the hero show the same frame, so the page's styles can swap them without a cross-fade.
  document.documentElement.dataset.cardOpening = '';
}

/**
 * Back from a project to the home page: the hero shrinks into its card, the
 * opening in reverse. The site flags the root with the project's href while the
 * hero is on screen (heroOnScreen), then calls this once the home page has
 * rendered with its scroll restored. The card takes the hero's name only if it's
 * on screen too; otherwise the hero leaves with its page.
 */
export function receiveHero(href: string) {
  const card = [...document.querySelectorAll<HTMLElement>('.project-card')].find(link => link.getAttribute('href') === href);
  const frame = card?.querySelector<HTMLElement>('.project-card-media');
  if (frame && onScreen(frame)) frame.style.viewTransitionName = 'project-hero';
}

/** Once a page change has settled, no card keeps the hero's name. */
export function releaseHero() {
  document.querySelectorAll<HTMLElement>('.project-card-media').forEach(frame => { frame.style.viewTransitionName = ''; });
}

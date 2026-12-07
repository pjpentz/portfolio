import { onScreen } from './onScreen.ts';

/** Whether the hero media is on screen, so going back home can shrink it into its card (receiveHero). */
export function heroOnScreen() {
  const frame = document.querySelector('.project-hero-media > .media-frame');
  return frame !== null && onScreen(frame);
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

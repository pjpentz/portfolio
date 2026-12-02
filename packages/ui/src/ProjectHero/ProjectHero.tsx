import type { ReactNode } from 'react';
import { onScreen } from '../behaviors/onScreen.ts';
import { cx } from '../cx.ts';
import './project-hero.css';

export type ProjectHeroProps = {
  /** A ProjectIntro. */
  intro: ReactNode;
  /** The large media: a MediaFrame. Hero media is not clickable. */
  media: ReactNode;
  /** hero: the media runs wider than the page column. wide: it lines up with the highlights. */
  width?: 'hero' | 'wide';
};

/** The project intro above a large media frame, centered and capped at the hero or wide width. */
export function ProjectHero({ intro, media, width = 'hero' }: ProjectHeroProps) {
  return (
    <div className={cx('project-hero', width === 'wide' && 'project-hero--wide')}>
      {intro}
      <div className="project-hero-media">{media}</div>
    </div>
  );
}

/** Whether the hero media is on screen, so going back home can shrink it into its card (receiveHero). */
export function heroOnScreen() {
  const frame = document.querySelector('.project-hero-media > .media-frame');
  return frame !== null && onScreen(frame);
}

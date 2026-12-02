import type { CSSProperties } from 'react';
import { photos } from '@portfolio/content';
import { PageIntro } from '@portfolio/ui';
import { photoUrl } from '../after-hours/media.ts';
import '../after-hours/rooms.css';
import { pageMeta } from '../share.ts';
import type { MetaArgs } from 'react-router';

// No generated route types: the route exists only while flags.afterHours is on.
export function meta({ location }: MetaArgs) {
  return pageMeta({ title: 'Photos · Patrick Pentz', description: 'Some of my favorite photos from over the years.', path: location.pathname });
}

/**
 * Photos: one grid, newest first, so a visitor meets the current eye before the
 * punchier early concert light. Every row is the same height, and each photo
 * keeps its own shape (the grid grows each one by its aspect ratio, in CSS, so
 * it holds before any script runs). No viewer: the grid is the page.
 */
export default function Photos() {
  return (
    <main id="content" tabIndex={-1} className="room-page room-page--wide">
      <PageIntro breadcrumbs={{ trail: [{ label: 'Home', href: '/' }], current: 'Photos' }} title="Photos" line="Some of my favorites" />
      <ul className="photo-grid" aria-label="Photos">
        {photos.map((photo, i) => (
          <li key={photo.file} className="photo-cell" style={{ '--ratio': photo.width / photo.height } as CSSProperties}>
            <img
              src={photoUrl(photo.file)}
              srcSet={photo.large ? `${photoUrl(photo.file)} ${photo.width}w, ${photoUrl(photo.large.file)} ${photo.large.width}w` : undefined}
              sizes={photo.large ? `(max-width: 639px) calc(${(photo.width / photo.height).toFixed(3)} * 140px), calc(${(photo.width / photo.height).toFixed(3)} * 300px)` : undefined}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading={i < 6 ? 'eager' : 'lazy'}
              // The first row is what a visitor sees first: it goes ahead of the rest.
              fetchPriority={i < 3 ? 'high' : undefined}
              decoding="async"
            />
          </li>
        ))}
      </ul>
    </main>
  );
}

import type { CSSProperties } from 'react';
import { photos, type Photo } from '@portfolio/content';
import { LOADING_PULSE, PageIntro } from '@portfolio/ui';
import { photoUrl } from '../after-hours/photo-media.ts';
import { useImageLoaded } from '../after-hours/useImageLoaded.ts';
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
          <PhotoCell key={photo.file} photo={photo} eager={i < 3} />
        ))}
      </ul>
    </main>
  );
}

function PhotoCell({ photo, eager }: { photo: Photo; eager: boolean }) {
  const src = photoUrl(photo.file);
  const img = useImageLoaded(src);
  return (
    <li className={img.loading ? `photo-cell ${LOADING_PULSE}` : 'photo-cell'} style={{ '--ratio': photo.width / photo.height } as CSSProperties}>
      <img
        ref={img.ref}
        src={src}
        srcSet={photo.large ? `${src} ${photo.width}w, ${photoUrl(photo.large.file)} ${photo.large.width}w` : undefined}
        sizes={photo.large ? `(max-width: 639px) calc(${(photo.width / photo.height).toFixed(3)} * 140px), calc(${(photo.width / photo.height).toFixed(3)} * 300px)` : undefined}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        // Only the first row loads eagerly so slow connections don't compete over two rows at once.
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        onLoad={img.onLoad}
        onError={img.onError}
      />
    </li>
  );
}

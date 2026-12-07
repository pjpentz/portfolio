import { useEffect, useId } from 'react';
import { useSearchParams } from 'react-router';
import { ARCHIVE_TABS, archiveFor, archiveThumbs, type ArchiveFilter } from '@portfolio/content';
import { Action, LOADING_PULSE, PageIntro } from '@portfolio/ui';
import { rememberArchiveTab } from '../after-hours/archive-return.ts';
import { archiveThumbUrl } from '../after-hours/archive-thumbs-media.ts';
import { useImageLoaded } from '../after-hours/useImageLoaded.ts';
import '../after-hours/rooms.css';
import { pageMeta } from '../share.ts';
import type { MetaArgs } from 'react-router';

// No generated route types: the route exists only while flags.afterHours is on.
export function meta({ location }: MetaArgs) {
  return pageMeta({ title: 'Archive · Patrick Pentz', description: 'More of my work, old and new: SimplePractice, Liferay, personal projects and freelance.', path: location.pathname });
}

/**
 * The Archive: older work as a list. All opens first, personal projects, then
 * product work, then freelance; each kind also has its own tab. Each row opens
 * the project's page.
 */
export default function Archive() {
  // The tab is in the URL (?tab=freelance), so going back from a project restores it.
  const [params, setParams] = useSearchParams();
  const tab: ArchiveFilter = ARCHIVE_TABS.find(t => t.id === params.get('tab'))?.id ?? 'all';
  const setTab = (next: ArchiveFilter) => setParams(next === 'all' ? {} : { tab: next }, { replace: true, preventScrollReset: true });
  // A project's way back opens this tab again.
  useEffect(() => rememberArchiveTab(tab === 'all' ? '' : `?tab=${tab}`), [tab]);
  const panelId = useId();
  const rows = archiveFor(tab);
  return (
    <main id="content" tabIndex={-1} className="room-page">
      <PageIntro breadcrumbs={{ trail: [{ label: 'Home', href: '/' }], current: 'Archive' }} title="Archive" line="More of my work, old and new" />
      <section className="archive-list" aria-label="Projects">
        <div className="archive-tabs" role="tablist" aria-label="Kind of work">
          {ARCHIVE_TABS.map(item => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${panelId}-${item.id}`}
              aria-selected={item.id === tab}
              aria-controls={panelId}
              tabIndex={item.id === tab ? 0 : -1}
              className="archive-tab type-label-md"
              onClick={() => setTab(item.id)}
              onKeyDown={event => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                const step = event.key === 'ArrowRight' ? 1 : ARCHIVE_TABS.length - 1;
                const next = ARCHIVE_TABS[(ARCHIVE_TABS.findIndex(t => t.id === tab) + step) % ARCHIVE_TABS.length];
                if (!next) return;
                setTab(next.id);
                document.getElementById(`${panelId}-${next.id}`)?.focus();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div id={panelId} role="tabpanel" aria-labelledby={`${panelId}-${tab}`}>
          <ul role="list" className="archive-rows">
            {rows.map((project, index) => {
              const thumb = archiveThumbs[project.id];
              return (
                <li key={project.id}>
                  <Action href={`/archive/${project.id}`} className="archive-row">
                    <ArchiveThumb thumb={thumb} eager={index < 6} priority={index < 6} />
                    <span className="archive-row-text">
                      <span className="archive-row-title type-body-lg">{project.title}</span>
                      <span className="archive-row-company type-label-md">{project.company}</span>
                    </span>
                    <span className="archive-row-year type-mono-sm">{project.year}</span>
                  </Action>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </main>
  );
}

function ArchiveThumb({ thumb, eager, priority }: { thumb: (typeof archiveThumbs)[string] | undefined; eager: boolean; priority: boolean }) {
  const src = thumb ? archiveThumbUrl(thumb.file) : '';
  const img = useImageLoaded(src);
  return (
    <span className={`archive-thumb${thumb && img.loading ? ` ${LOADING_PULSE}` : ''}`} data-fit={thumb?.fit}>
      {thumb && (
        <img
          ref={img.ref}
          src={src}
          alt=""
          width={thumb.width}
          height={thumb.height}
          // Load the visible top rows immediately so above-the-fold thumbnails don't wait for layout.
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onLoad={img.onLoad}
          onError={img.onError}
        />
      )}
    </span>
  );
}

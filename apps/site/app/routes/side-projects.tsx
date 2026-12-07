import { slopTools, type SlopTool } from '@portfolio/content';
import { PageIntro, PlaybackCoordinator, VideoPlayback } from '@portfolio/ui';
import { slopUrl } from '../after-hours/slop-media.ts';
import '../after-hours/rooms.css';
import '../after-hours/slop.css';
import { pageMeta } from '../share.ts';
import type { MetaArgs } from 'react-router';

// The first clip's still, fetched ahead of everything else on the page, so the
// first thing a visitor sees is its frame rather than an empty card. A clip with
// a dark recording opens on the system theme's still, so that's the one fetched.
export function links() {
  const first = slopTools[0];
  if (!first) return [];
  const still = (file: string, media?: string) => ({ rel: 'preload', href: slopUrl(file), as: 'image', fetchPriority: 'high', ...(media ? { media } : {}) });
  return first.dark
    ? [still(`${first.id}.avif`, '(prefers-color-scheme: light)'), still(`${first.id}-dark.avif`, '(prefers-color-scheme: dark)')]
    : [still(`${first.id}.avif`)];
}

// No generated route types: the route exists only while flags.slopMachine is on.
export function meta({ location }: MetaArgs) {
  return pageMeta({ title: 'Slop machine · Patrick Pentz', description: 'Personal tools and experiments.', path: location.pathname });
}

/**
 * The Slop machine: the title and line, then every tool with its clip and name.
 * Text only, like the other rooms' pages (Patrick, October 10, 2026). Each tool's
 * one-liner is off the page for now and stays in the content (November 6, 2026).
 * Every clip on screen plays: the page shows several at once, and the site's
 * two-at-a-time limit left the rest still, like a wall of paused videos. The
 * clips are short, small and muted. Each keeps its Pause button, and reduced
 * motion still shows stills (November 6, 2026).
 */
export default function SideProjects() {
  return (
    <main id="content" tabIndex={-1} className="room-page">
      <PageIntro breadcrumbs={{ trail: [{ label: 'Home', href: '/' }], current: 'Slop machine' }} title="Slop machine" line="Personal tools and experiments" />
      <section className="slop-tools" aria-label="Every tool">
        <PlaybackCoordinator limit={slopTools.length}>
          {slopTools.map(tool => (
            <figure key={tool.id} className="slop-tool">
              <Clip tool={tool} />
              <figcaption className="slop-name type-body-lg">{tool.name}</figcaption>
            </figure>
          ))}
        </PlaybackCoordinator>
      </section>
    </main>
  );
}

/** A tool's short recording: the real app with sample data and a drawn pointer, in the page's theme when it has both. */
function Clip({ tool }: { tool: SlopTool }) {
  const dark = tool.dark ? { src: slopUrl(`${tool.id}-dark.mp4`), poster: slopUrl(`${tool.id}-dark.avif`) } : undefined;
  return (
    <div className="tool-clip">
      <VideoPlayback src={slopUrl(`${tool.id}.mp4`)} poster={slopUrl(`${tool.id}.avif`)} dark={dark} label={tool.name} description={tool.description} />
    </div>
  );
}

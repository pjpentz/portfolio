import { useId, type CSSProperties } from 'react';
import { findProject, mbcOutcomes, neighbors, type Media, type Neighbor, type ProjectSlug } from '@portfolio/content';
import { DemoPlayback, Highlight, MediaFrame, Outcomes, ProjectHero, ProjectIntro, ProjectPagination, SectionHeading, StorySection } from '@portfolio/ui';
import { demos } from './demos.ts';
import './routes/project.css';
import { heroStill } from './hero-stills.ts';

/**
 * A project page under the site header: the intro and hero, the highlights and the
 * story. The project route and the Delight lab share it. `hrefFor` maps the page's
 * links to the site's own pages (the breadcrumb and the project navigation), so the
 * lab can keep the pages it has inside the test.
 */
export function ProjectPage({ slug, hrefFor = path => path }: { slug: ProjectSlug; hrefFor?: (path: string) => string }) {
  const project = findProject(slug);
  const highlightsId = useId();
  const storyId = useId();
  if (!project) return null;
  const { previous, next } = neighbors(project.slug);
  const linked = (neighbor?: Neighbor): Neighbor | undefined => neighbor && { ...neighbor, href: hrefFor(neighbor.href) };
  const links = project.links.flatMap(link => (link.href ? [{ ...link, href: link.href }] : []));

  return (
    // The Music button's sun takes the project's colour on its page (MusicControl's project-accent.ts reads it).
    <main id="content" tabIndex={-1} className="project" data-music-project="" style={{ '--music-project-color': project.musicColor } as CSSProperties}>
      <ProjectHero
        intro={
          <ProjectIntro
            breadcrumbs={{ trail: [{ label: 'Home', href: hrefFor('/') }], current: project.name }}
            title={project.title}
            summary={project.summary}
            meta={project.meta}
            links={links}
            layout="stacked"
          />
        }
        media={<ProjectMedia media={project.hero} label={project.name} priority />}
        width="wide"
      />

      <section className="project-highlights" aria-labelledby={highlightsId}>
        <SectionHeading id={highlightsId} title="Highlights" />
        {project.highlights.map(highlight => (
          <Highlight key={highlight.title} title={highlight.title}>
            <ProjectMedia media={highlight} label={highlight.title} />
          </Highlight>
        ))}
      </section>

      <section className="project-story" aria-labelledby={storyId}>
        <SectionHeading id={storyId} title="Story" />
        {project.story.map(section => <StorySection key={section.title} {...section} />)}
        <ProjectPagination previous={linked(previous)} next={linked(next)} />
      </section>
    </main>
  );
}

/**
 * A coded demo when the scene exists, a figure built for the page, otherwise a
 * labeled 4:3 placeholder. `priority` fetches its still at once: only the hero's.
 */
function ProjectMedia({ media, label, priority = false }: { media: Media; label: string; priority?: boolean }) {
  if (media.figure === 'mbc-outcomes') return <Outcomes {...mbcOutcomes} />;
  const load = media.demo ? demos[media.demo] : undefined;
  return (
    <MediaFrame placeholder={media.placeholder}>
      {/* Keyed by demo: the route stays mounted between projects, and each demo loads its own scene. */}
      {load && <DemoPlayback key={media.demo} load={load} label={label} placeholder={media.placeholder} frozen={media.frozen} still={media.demo ? heroStill(media.demo, 'page', priority) : undefined} />}
    </MediaFrame>
  );
}

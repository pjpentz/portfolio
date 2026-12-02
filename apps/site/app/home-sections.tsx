import { useId, type ReactNode } from 'react';
import { about, experience, profile, projects, type Project } from '@portfolio/content';
import portrait from '@portfolio/content/media/portrait.jpg';
import portraitDark from '@portfolio/content/media/portrait-dark.jpg';
import { About, ExperienceRow, HeroPlayback, ProjectCard, SectionHeading } from '@portfolio/ui';
import { demos, heroLifts } from './demos.ts';
import { useSiteOption } from './options.ts';
import { heroStill } from './hero-stills.ts';

const momentFiles = import.meta.glob<string>('../../../content/media/moments/*.{avif,jpg,webp}', { eager: true, query: '?url', import: 'default' });
const moments = about.moments.flatMap(file => momentFiles[`../../../content/media/moments/${file}`] ?? []);

/**
 * The home page below the hero: Select work, About and Experience. The home route
 * and the labs share it. Each card holds its project's hero, which plays in view;
 * `cardMedia` can swap it. The Delight test passes its own About section, whose
 * buttons can carry Edge light, and `hrefFor`, which keeps the Saywave card inside
 * the test.
 */
export function HomeSections({
  cardMedia,
  aboutSection,
  hrefFor = path => path,
  duration = experience.duration,
}: { cardMedia?: (project: Project) => ReactNode; aboutSection?: ReactNode; hrefFor?: (path: string) => string; duration?: string } = {}) {
  const media = cardMedia ?? heroMedia;
  // The role line under each name is gone (Patrick, October 31, 2026); the year at the name's right is on trial.
  const showYear = useSiteOption('cardyear', ['none', 'year'], 'none') === 'year';
  const workId = useId();
  const experienceId = useId();
  return (
    <>
      <section className="home-work" aria-labelledby={workId}>
        <SectionHeading id={workId} title="Select work" />
        {projects.map(project => (
          <ProjectCard
            key={project.slug}
            href={hrefFor(`/work/${project.slug}`)}
            label={project.name}
            date={showYear ? yearOf(project) : undefined}
            placeholder={project.cardMedia}
            media={media(project)}
          />
        ))}
      </section>

      {aboutSection ?? <About bio={about.bio} portrait={{ src: portrait, darkSrc: portraitDark, alt: about.portraitAlt }} moments={moments} linkedinHref={profile.linkedin} resumeHref={profile.resumePage} />}

      <section className="home-experience" aria-labelledby={experienceId}>
        <SectionHeading id={experienceId} title="Experience" meta={duration} />
        <div>
          {experience.roles.map(role => <ExperienceRow key={`${role.company} ${role.role}`} {...role} />)}
        </div>
      </section>
    </>
  );
}

/** The project's year, from its details, for the year at a card name's right (a dev-only option). */
function yearOf(project: Project) {
  return project.meta.find(item => item.label === 'Year')?.value;
}

/** A project's hero in its card, when the project has one. The first card's still loads at once. */
function heroMedia(project: Project) {
  const demo = project.hero.demo;
  const first = project === projects[0];
  return demo ? <HeroPlayback load={demos[demo]} lift={heroLifts[demo]} placeholder={project.cardMedia} still={heroStill(demo, 'card', first)} /> : undefined;
}

import { useEffect, useId } from 'react';
import type { SceneDefinition, Theme } from '@portfolio/demo-engine/react';
import { DemoPlayback, DisplaySettingsProvider, Highlight, MediaFrame, ProjectHero, ProjectIntro, SectionHeading, StorySection } from '@portfolio/ui';
import '../../../site/app/site.css';
import '../../../site/app/routes/project.css';
import '../../../site/app/after-hours/rooms.css';
import './page.css';

/**
 * Pages that aren't on the site yet, laid out with the site's own components,
 * so Patrick can review each whole page before it joins content/src. Studio
 * only (?view=page). Since the split on November 30, 2026 there are three:
 * the AI practice simulator project, the Offsite trip guide in the Archive,
 * and the combined Analytics offsite page it came from, kept for comparison
 * (the default, so earlier links still open it).
 */
type Load = () => Promise<SceneDefinition>;
const scene = {
  offsiteHero: () => import('@portfolio/scene-offsite-hero').then(m => m.offsiteHero),
  board: () => import('@portfolio/scene-offsite-board').then(m => m.offsiteBoard),
  agent: () => import('@portfolio/scene-offsite-agent').then(m => m.offsiteAgent),
  build: () => import('@portfolio/scene-offsite-build').then(m => m.offsiteBuild),
  guide: () => import('@portfolio/scene-offsite-guide').then(m => m.offsiteGuide),
  simHero: () => import('@portfolio/scene-offsite-sim-hero').then(m => m.offsiteSimHero),
  prototype: () => import('@portfolio/scene-offsite-prototype').then(m => m.offsitePrototype),
  reports: () => import('@portfolio/scene-offsite-reports').then(m => m.offsiteReports),
  team: () => import('@portfolio/scene-offsite-team').then(m => m.offsiteTeam),
  eggs: () => import('@portfolio/scene-offsite-eggs').then(m => m.offsiteEggs),
} satisfies Record<string, Load>;

/** A highlight's scene, or one that doesn't move, drawn once with no playback. */
type Demo = Load | { frozen: Load };
type ProjectPage = { kind: 'project'; label: string; draft?: string; hero: Load; demos: Record<string, Demo> };

/**
 * The drafts are private notes in docs/context, which the public copy of the repo
 * leaves out (tools/publish.ts). A project page whose draft isn't here isn't listed.
 */
const drafts = import.meta.glob<string>('../../../../docs/context/projects/*/draft.md', { eager: true, query: '?raw', import: 'default' });
const draftOf = (project: string): string | undefined => drafts[`../../../../docs/context/projects/${project}/draft.md`];
type ArchivePage = {
  kind: 'archive';
  label: string;
  title: string;
  line: string;
  company: string;
  year: string;
  /** A link out, as a project page's button. "View guide" waits on the guide's public copy. */
  link?: string;
  sections: { title?: string; demo: Load; label: string }[];
};

const PAGES: Record<string, ProjectPage | ArchivePage> = {
  simulator: {
    kind: 'project',
    label: 'Simulator',
    draft: draftOf('practice-simulator'),
    hero: scene.simHero,
    demos: {
      'Prototype with simulated practice data': scene.reports,
      // Still, not a video (Patrick, November 30).
      'How I built the simulation': { frozen: scene.build },
      'Workshop I designed and ran': scene.board,
      'Some of what the team built': { frozen: scene.team },
    },
  },
  'trip-guide': {
    kind: 'archive',
    label: 'Trip guide',
    title: 'Offsite trip guide',
    line: "A trip guide for my team's offsite, built as a Claude artifact in a day",
    company: 'SimplePractice',
    year: '2026',
    link: 'View guide',
    // The phone leads: it's a guide for the trip, used on the go (Patrick, November 30).
    sections: [
      { demo: scene.guide, label: 'The trip guide on a phone' },
      { title: 'Easter eggs', demo: scene.eggs, label: 'Easter eggs' },
    ],
  },
  offsite: {
    kind: 'project',
    label: 'Combined',
    draft: draftOf('analytics-offsite'),
    hero: scene.offsiteHero,
    demos: {
      'Hands-on AI workshop': scene.board,
      'A practice an agent can read': scene.agent,
      'Realistic practice data, built with models': scene.build,
      'Trip guide built in a day': scene.guide,
    },
  },
};
const listed = (page: ProjectPage | ArchivePage | undefined): page is ProjectPage | ArchivePage => page !== undefined && (page.kind === 'archive' || page.draft !== undefined);
const ORDER = (['simulator', 'trip-guide', 'offsite'] as const).filter(p => listed(PAGES[p]));

/** The draft's page: title, summary, facts, link, highlight labels and story sections. */
function parse(markdown: string) {
  const lines = markdown.split('\n');
  const title = (lines.find(l => l.startsWith('# ')) ?? '').slice(2).trim();
  const summary = lines.find((l, i) => i > 0 && l.trim() && !l.startsWith('#')) ?? '';
  const fact = (name: string) => lines.find(l => l.startsWith(`${name}: `))?.slice(name.length + 2).trim() ?? '';
  const sections = markdown.split(/^## /m).slice(1).map(block => {
    const [heading = '', ...rest] = block.split('\n');
    return { title: heading.trim(), body: rest.join('\n').trim() };
  });
  const highlights = (sections.find(s => s.title === 'Highlights')?.body ?? '').split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).trim());
  const story = sections.filter(s => s.title !== 'Highlights');
  return { title, summary, role: fact('Role'), year: fact('Year'), link: fact('Link'), highlights, story };
}

export function PagePreview({ theme }: { theme: Theme }) {
  // The page asked for, or the combined one, or the first listed: the bar and the theme link follow the one shown.
  const requested = new URLSearchParams(window.location.search).get('page') ?? 'offsite';
  const id = [requested, 'offsite', ...ORDER].find(p => listed(PAGES[p])) ?? requested;
  const page = PAGES[id];
  const title = page?.kind === 'archive' ? page.title : parse(page?.draft ?? '').title;
  useEffect(() => {
    document.title = `${title} · Page preview`;
  }, [title]);
  const other = theme === 'dark' ? 'light' : 'dark';
  const href = (p: string, t: Theme) => `?view=page&page=${p}&theme=${t}`;
  // Set before DisplaySettingsProvider reads the root's settings in its effect, so demos and the page share the requested theme.
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme;
  return (
    <DisplaySettingsProvider persist={false}>
      <nav className="page-preview-bar type-label-md" aria-label="Page previews">
        {ORDER.map(p => (
          <a key={p} href={href(p, theme)} aria-current={p === id ? 'page' : undefined}>{PAGES[p]?.label}</a>
        ))}
        <a className="page-preview-theme" href={href(id, other)}>Show {other}</a>
      </nav>
      {page?.kind === 'archive' ? <Archive page={page} /> : page ? <Project page={page} /> : null}
    </DisplaySettingsProvider>
  );
}

function Project({ page }: { page: ProjectPage }) {
  const draft = parse(page.draft ?? '');
  const highlightsId = useId();
  const storyId = useId();
  return (
    <main id="content" tabIndex={-1} className="project">
      <ProjectHero
        intro={
          <ProjectIntro
            breadcrumbs={{ trail: [{ label: 'Home', href: '#' }], current: draft.title }}
            title={draft.title}
            summary={draft.summary}
            meta={[{ label: 'Role', value: draft.role }, { label: 'Year', value: draft.year }]}
            // "View itinerary" waits on its public copy; the button shows where it will sit.
            links={draft.link ? [{ label: draft.link, href: '#' }] : []}
            layout="stacked"
          />
        }
        media={<Media demo={page.hero} label={draft.title} />}
        width="wide"
      />
      <section className="project-highlights" aria-labelledby={highlightsId}>
        <SectionHeading id={highlightsId} title="Highlights" />
        {draft.highlights.map(title => (
          <Highlight key={title} title={title}>
            <Media demo={page.demos[title]} label={title} />
          </Highlight>
        ))}
      </section>
      <section className="project-story" aria-labelledby={storyId}>
        <SectionHeading id={storyId} title="Story" />
        {draft.story.map(section => <StorySection key={section.title} {...section} />)}
      </section>
    </main>
  );
}

/**
 * An Archive project as apps/site/app/routes/archive-project.tsx lays it out:
 * the small header, a lead, then short titled sections. Here each piece is the
 * coded scene on its card; on the site they'll be recordings of these scenes.
 */
function Archive({ page }: { page: ArchivePage }) {
  return (
    <main id="content" tabIndex={-1} className="room-page">
      <ProjectIntro
        breadcrumbs={{ trail: [{ label: 'Home', href: '#' }, { label: 'Archive', href: '#' }], current: page.title }}
        title={page.title}
        summary={page.line}
        meta={[{ label: 'Company', value: page.company }, { label: 'Year', value: page.year }]}
        links={page.link ? [{ label: page.link, href: '#' }] : []}
        layout="stacked"
      />
      <div className="archive-sections">
        {page.sections.map((section, i) => (
          <section key={section.title ?? i} className="archive-section" aria-label={section.title ?? page.title}>
            {section.title ? <h2 className="type-body-xl">{section.title}</h2> : null}
            <Media demo={section.demo} label={section.label} />
          </section>
        ))}
      </div>
    </main>
  );
}

function Media({ demo, label }: { demo: Demo | undefined; label: string }) {
  const load = demo && typeof demo === 'object' ? demo.frozen : demo;
  const frozen = !!demo && typeof demo === 'object';
  return (
    <MediaFrame placeholder={label}>
      {load ? <DemoPlayback load={load} label={label} placeholder={label} frozen={frozen} /> : null}
    </MediaFrame>
  );
}

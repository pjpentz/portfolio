// Which demos each prerendered page opens with, for their coded stills
// (still-markup/). Each route passes its own content, so a page's code holds
// only what it already shows; the stills tool (tools/demo-stills.ts) and the
// build read every page at once with stillPages().
import type { ArchiveProject, DemoId, Project } from '@portfolio/content';
import type { StillPlace } from '@portfolio/ui';

/** A demo on a page, where it opens (a home card or a player), and whether it's a frozen figure. */
export type PageStill = { demo: DemoId; place: StillPlace; frozen: boolean };

/**
 * The most a coded still may add to its page, compressed: its markup and its
 * canvases' pictures. About a whole project page's HTML before coded stills.
 * The build drops a still past it to its image, or to nothing, and says so
 * (still-markup/render.tsx).
 */
export const STILL_BUDGET = 10 * 1024;

/**
 * Demos that skip their coded still, measured past STILL_BUDGET on Dec 4 (KB
 * added, compressed): the heroes among them open on their image still, and
 * the highlights breathe gray, with no pill, until their scene arrives. Listed
 * here so the build stays quiet and the stills tool doesn't capture them.
 *
 * - spr-hero, about 20: two whole apps, the new one under the old. In light
 *   mode the old app is a 42 KB screenshot the still would wait for anyway.
 * - spr-branding 14.1, spr-navigation 17.5, spr-theming 10.3: whole apps.
 * - mbc-scheduling 16.1, mbc-scoring 17.1, mbc-progress 17.3: charts drawn as
 *   hundreds of SVG shapes.
 * - saywave-visualizers 19.2: mostly its canvases' pictures, in two themes.
 * - gummygrab-board 15.9: its small screenshots, which the build inlines.
 */
const SKIPPED: ReadonlySet<DemoId> = new Set(['spr-hero', 'spr-branding', 'spr-navigation', 'spr-theming', 'mbc-scheduling', 'mbc-scoring', 'mbc-progress', 'saywave-visualizers', 'gummygrab-board']);

const still = (demo: DemoId | undefined, place: StillPlace, frozen = false): PageStill[] => (demo && !SKIPPED.has(demo) ? [{ demo, place, frozen }] : []);

/** Home: each project's hero, on its card. */
export const cardStills = (projects: readonly Project[]): PageStill[] => projects.flatMap(project => still(project.hero.demo, 'card'));

/** A project page: its hero, then each highlight with a demo. */
export const projectStills = (project: Project): PageStill[] => [project.hero, ...project.highlights].flatMap(media => still(media.demo, 'page', media.frozen));

/** An Archive project: each demo among its sections. */
export const archiveStills = (project: ArchiveProject): PageStill[] =>
  project.sections.flatMap(section => section.blocks.flatMap(block => ('demo' in block ? still(block.demo, 'page', block.frozen) : [])));

/** Every prerendered page with demos, by path. Archive pages only while After hours is on. */
export function stillPages(projects: readonly Project[], archive: readonly ArchiveProject[], afterHours: boolean): Map<string, PageStill[]> {
  const pages = new Map<string, PageStill[]>([['/', cardStills(projects)]]);
  for (const project of projects) pages.set(`/work/${project.slug}`, projectStills(project));
  if (afterHours) for (const project of archive) pages.set(`/archive/${project.id}`, archiveStills(project));
  for (const [path, stills] of pages) if (!stills.length) pages.delete(path);
  return pages;
}

/** A page's name in file names: home, work-mbc, archive-offsite-trip-guide. */
export const pageKey = (path: string): string => path.replace(/^\/+|\/+$/g, '').replace(/\//g, '-') || 'home';

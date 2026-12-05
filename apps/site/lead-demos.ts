// The scenes each page leads with, which root.tsx warms when a link to the page
// is hovered, focused or touched (app/route-prefetch.ts). vite.config.ts works
// them out from content at build time, so the root bundle carries only the ids.
import type { ArchiveProject, DemoId, Project } from '@portfolio/content';

/** By path: a project's hero and its first highlight demo, an Archive project's first demo. */
export function leadDemos(projects: readonly Project[], archive: readonly ArchiveProject[]): Record<string, DemoId[]> {
  return Object.fromEntries([
    ...projects.map(project => [`/work/${project.slug}`, [project.hero.demo, project.highlights.find(media => media.demo)?.demo].filter(demo => demo !== undefined)]),
    ...archive.flatMap(project => {
      const first = project.sections.flatMap(section => section.blocks).find(block => 'demo' in block);
      return first && 'demo' in first ? [[`/archive/${project.id}`, [first.demo]]] : [];
    }),
  ]);
}

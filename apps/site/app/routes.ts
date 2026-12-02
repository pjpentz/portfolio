import { existsSync } from 'node:fs';
import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';
import { archive } from '@portfolio/content/archive';
import { flags } from '@portfolio/content/flags';
import { projectSlugs } from '@portfolio/content/paths';

// The lab: sketch pages on the dev server only. The public copy of the repo leaves
// it out (tools/publish.ts), so its routes exist only where its folder does.
const lab = import.meta.env.DEV && existsSync(new URL('./lab', import.meta.url));

// One route per project rather than work/:slug or archive/:id, so an unknown
// project URL matches the * route that the static 404.html was prerendered from.
export default [
  index('routes/home.tsx'),
  route('resume', 'routes/resume.tsx'),
  route('design-system', 'routes/design-system.tsx'),
  // After hours, behind its flags until each room is polished.
  ...(flags.afterHours ? [
    route('archive', 'routes/archive.tsx'),
    ...archive.map(project => route(`archive/${project.id}`, 'routes/archive-project.tsx', { id: `archive-${project.id}` })),
    route('photos', 'routes/photos.tsx'),
  ] : []),
  ...(flags.afterHours && flags.slopMachine ? [route('side-projects', 'routes/side-projects.tsx')] : []),
  ...projectSlugs.map(slug => route(`work/${slug}`, 'routes/project.tsx', { id: `project-${slug}` })),
  // Sketches for the third display control, and the Delight test of its picks on real
  // pages. The dev server only: never built or prerendered.
  ...(lab ? [
    route('lab/third-control', 'routes/lab.third-control.tsx'),
    layout('lab/delight/DelightLayout.tsx', [
      route('lab/delight', 'lab/delight/DelightHome.tsx'),
      route('lab/delight/saywave', 'lab/delight/DelightSaywave.tsx'),
    ]),
  ] : []),
  // After hours curation for Checkpoint 1. The dev server only, like the lab above.
  ...(lab ? [route('lab/after-hours/archive', 'lab/after-hours/archive.tsx'), route('lab/after-hours/photos', 'lab/after-hours/photos.tsx')] : []),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;

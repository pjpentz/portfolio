import { findProject, projectSlugs, type ProjectSlug } from '@portfolio/content';
import { useLocation } from 'react-router';
import { ProjectPage } from '../project-page.tsx';
import type { Route } from './+types/project';
import { pageMeta } from '../share.ts';

/**
 * Each project has its own route (see routes.ts); the URL's last segment names it.
 * Read from the URL, not a loader, so moving to a project page waits on no data
 * request: on a slow connection that round trip was most of a click's wait.
 */
function slugOf(pathname: string): ProjectSlug | undefined {
  const segment = pathname.replace(/\/$/, '').split('/').pop();
  return projectSlugs.find(s => s === segment);
}

export function meta({ location }: Route.MetaArgs) {
  const slug = slugOf(location.pathname);
  const project = slug ? findProject(slug) : undefined;
  return project
    ? pageMeta({ title: `${project.name} · Patrick Pentz`, description: project.summary, path: location.pathname })
    : [{ title: 'Patrick Pentz' }];
}

export default function Project() {
  const { pathname } = useLocation();
  const slug = slugOf(pathname);
  if (!slug) throw new Error(`No project for ${pathname}`);
  return <ProjectPage slug={slug} />;
}

import { findProject, projectSlugs } from '@portfolio/content';
import { ProjectPage } from '../project-page.tsx';
import type { Route } from './+types/project';
import { pageMeta } from '../share.ts';

/** Each project has its own route (see routes.ts); the URL's last segment names it. */
export function loader({ url }: Route.LoaderArgs) {
  const segment = url.pathname.replace(/\/$/, '').split('/').pop();
  const slug = projectSlugs.find(s => s === segment);
  if (!slug) throw new Error(`No project for ${url.pathname}`);
  return { slug };
}

export function meta({ loaderData, location }: Route.MetaArgs) {
  const project = loaderData ? findProject(loaderData.slug) : undefined;
  return project
    ? pageMeta({ title: `${project.name} · Patrick Pentz`, description: project.summary, path: location.pathname })
    : [{ title: 'Patrick Pentz' }];
}

export default function Project({ loaderData }: Route.ComponentProps) {
  return <ProjectPage slug={loaderData.slug} />;
}

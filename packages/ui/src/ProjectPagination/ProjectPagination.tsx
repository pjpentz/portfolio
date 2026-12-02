import { ProjectNavigationLink, type ProjectNavigationLinkProps } from '../ProjectNavigationLink/ProjectNavigationLink.tsx';
import './project-pagination.css';

type Side = Omit<ProjectNavigationLinkProps, 'direction'>;

/** The end of a project page: a divider, then previous on the left and next on the right. */
export function ProjectPagination({ previous, next }: { previous?: Side; next?: Side }) {
  return (
    <nav className="project-pagination" aria-label="Projects">
      {previous && <ProjectNavigationLink {...previous} direction="previous" />}
      {next && <ProjectNavigationLink {...next} direction="next" />}
    </nav>
  );
}

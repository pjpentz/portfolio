import { Breadcrumbs, type BreadcrumbsProps } from '../Breadcrumbs/Breadcrumbs.tsx';
import './page-intro.css';

export type PageIntroProps = {
  breadcrumbs: BreadcrumbsProps;
  /** The page's h1. */
  title: string;
  /** One line under the title, in the voice of a project summary. */
  line: string;
};

/** The top of a page that isn't a case study: the breadcrumb, the title and one line, in the case studies' own type. */
export function PageIntro({ breadcrumbs, title, line }: PageIntroProps) {
  return (
    <header className="page-intro">
      <Breadcrumbs {...breadcrumbs} />
      <h1 className="type-heading-1">{title}</h1>
      <p className="type-lead">{line}</p>
    </header>
  );
}

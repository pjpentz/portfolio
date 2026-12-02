import { Breadcrumbs, type BreadcrumbsProps } from '../Breadcrumbs/Breadcrumbs.tsx';
import { Button } from '../Button/Button.tsx';
import type { IconName } from '../Icon/paths.ts';
import { MetadataItem, type MetadataItemProps } from '../MetadataItem/MetadataItem.tsx';
import { cx } from '../cx.ts';
import './project-intro.css';

export type ProjectIntroProps = {
  breadcrumbs: BreadcrumbsProps;
  /** The page's h1. */
  title: string;
  summary: string;
  meta: MetadataItemProps[];
  /**
   * Outline buttons to the live product, each opening in a new tab. On hover and
   * keyboard focus each stretches to take the external-link icon, as LinkedIn
   * does, so it says it leaves the site. They wrap when space runs out.
   */
  links: { label: string; icon?: IconName; href: string }[];
  /** side: the facts sit beside the copy on desktop. stacked: they stay under it at every size. */
  layout?: 'side' | 'stacked';
};

/**
 * The top of a project page: breadcrumbs, title and summary, then the facts and
 * links. Desktop sets the facts beside the copy unless the layout is stacked;
 * tablet and phones always stack them.
 */
export function ProjectIntro({ breadcrumbs, title, summary, meta, links, layout = 'side' }: ProjectIntroProps) {
  return (
    <div className={cx('project-intro', layout === 'stacked' && 'project-intro--stacked')}>
      <div className="project-intro-copy">
        <div className="project-intro-title-group">
          <Breadcrumbs {...breadcrumbs} />
          <h1 className="project-intro-title type-heading-1">{title}</h1>
        </div>
        <p className="project-intro-summary type-lead">{summary}</p>
      </div>
      <div className="project-intro-details">
        <dl className="project-intro-meta">
          {meta.map(item => <MetadataItem key={item.label} {...item} />)}
        </dl>
        {links.length > 0 && (
          <div className="project-intro-links">
            {links.map(link => (
              <Button key={link.href} href={link.href} appearance="outline" size="regular" icon={link.icon} trailingIcon="external" label={link.label} newTab />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

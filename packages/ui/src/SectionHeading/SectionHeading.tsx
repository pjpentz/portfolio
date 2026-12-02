import { cx } from '../cx.ts';
import './section-heading.css';

export type SectionHeadingProps = {
  title: string;
  /** A count or duration beside the title, such as "11 yrs". */
  meta?: string;
  /** The heading element's id, for aria-labelledby on the section. */
  id?: string;
  /** Visual style stays heading/2; the level follows the page outline. */
  level?: 2 | 3;
  className?: string;
};

/** The title and divider that open a page section. */
export function SectionHeading({ title, meta, id, level = 2, className }: SectionHeadingProps) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className={cx('section-heading', className)}>
      <Heading id={id} className="section-heading-title type-heading-2">{title}</Heading>
      {meta && <p className="section-heading-meta type-mono-sm">{meta}</p>}
    </div>
  );
}

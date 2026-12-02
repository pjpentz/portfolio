import type { ReactNode } from 'react';
import './highlight.css';

export type HighlightProps = {
  title: string;
  /** A MediaFrame, usually with a DemoPlayback inside. */
  children: ReactNode;
  level?: 3 | 4;
};

/** One highlight on a project page: a title over its media. */
export function Highlight({ title, children, level = 3 }: HighlightProps) {
  const Heading = level === 3 ? 'h3' : 'h4';
  return (
    <div className="highlight">
      <Heading className="highlight-title type-body-xl">{title}</Heading>
      {children}
    </div>
  );
}

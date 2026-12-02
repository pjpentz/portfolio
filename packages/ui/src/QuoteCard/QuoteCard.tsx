import type { CSSProperties } from 'react';
import { cx } from '../cx.ts';
import './quote-card.css';

export type QuoteCardProps = {
  /** The words, without quotation marks; the card adds them and hangs the opening one. */
  text: string;
  /** Who said it, by role, never a name unless they've agreed. */
  source: string;
  className?: string;
  style?: CSSProperties;
};

/** A real person's words on the card surface: the quote at the top, who said it at the bottom. */
export function QuoteCard({ text, source, className, style }: QuoteCardProps) {
  return (
    <figure className={cx('quote-card', className)} style={style}>
      <blockquote className="type-body-xl">“{text}”</blockquote>
      <figcaption className="type-label-md">{source}</figcaption>
    </figure>
  );
}

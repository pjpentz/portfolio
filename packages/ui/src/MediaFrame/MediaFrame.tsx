import type { ReactNode } from 'react';
import { cx } from '../cx.ts';
import './media-frame.css';

export type MediaFrameProps = {
  /** 4:3 for every coded demo; 8:3 only for stills and ordinary video. */
  ratio?: '4:3' | '8:3';
  /** The image, video or DemoPlayer. Without it the frame shows `placeholder`. */
  children?: ReactNode;
  /** Names what the frame will hold, in muted text. */
  placeholder?: string;
  className?: string;
};

/** The card-colored frame that holds a still or a coded demo at a fixed ratio. */
export function MediaFrame({ ratio = '4:3', children, placeholder = 'Media', className }: MediaFrameProps) {
  return (
    <div className={cx('media-frame', className)} data-ratio={ratio}>
      {children ?? <span className="media-frame-placeholder type-label-sm">{placeholder}</span>}
    </div>
  );
}

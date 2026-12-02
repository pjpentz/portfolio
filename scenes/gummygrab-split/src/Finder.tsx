import type { CSSProperties } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import type { ImageSet } from './assets.ts';
import { LineIcon } from './icons.tsx';

export type FinderFile = { n: 1 | 2 | 3 | 4 | 5; name: string; size: string };

type Props = {
  /** Thumbnails: the captured pieces, in the stage's theme. */
  pieces: ImageSet['piece'];
  /** Files in list order, newest first. */
  files: readonly FinderFile[];
  /** Selected files, by sort number. */
  selected: readonly number[];
  /** Finder is the active app: blue selection and colored traffic lights. */
  active: boolean;
  /** Finder sits above Figma; once Figma is clicked it drops behind. */
  front: boolean;
  style?: CSSProperties;
  /** Skip thumbnails, e.g. while the engine measures targets. */
  bare?: boolean;
};

/**
 * The Downloads folder in Finder's list view, at real size: 20px rows, middle-
 * truncated names, as in the recording. Rows use the arrow cursor: files are
 * selected and dragged, not clicked like links.
 *
 * Cursor targets: file:<n> for each row.
 */
export function Finder({ pieces, files, selected, active, front, style, bare = false }: Props) {
  // Empty rows below the files keep Finder's alternating stripes.
  const filler = Math.max(0, 7 - files.length);
  return (
    <div className={cx('ggs-finder', active && 'is-active')} data-layer={front ? '1' : '0'} style={style}>
      <div className="ggs-finder-bar">
        <span className={cx('ggs-lights', active && 'is-active')}><i /><i /><i /></span>
        <span className="ggs-finder-title">Downloads</span>
        <LineIcon name="chevronsRight" size={18} />
        <LineIcon name="search" size={18} />
      </div>
      <div className="ggs-finder-head"><span>Name</span><span>Size</span></div>
      <div className="ggs-finder-rows">
        {files.map((file, i) => {
          const isSelected = selected.includes(file.n);
          const next = files[i + 1];
          return (
            <div key={file.n} className={cx('ggs-finder-row', isSelected && 'is-selected', isSelected && next && selected.includes(next.n) && 'is-joined')} {...target(`file:${file.n}`)}>
              <span className="ggs-finder-thumb">{!bare && <img src={pieces[file.n]} alt="" decoding="async" draggable={false} />}</span>
              <span className="ggs-finder-name">{file.name}</span>
              <span className="ggs-finder-size">{file.size}</span>
            </div>
          );
        })}
        {Array.from({ length: filler }, (_, i) => <div key={`empty${i}`} className="ggs-finder-row" />)}
      </div>
      <div className="ggs-finder-scroll"><i /></div>
    </div>
  );
}

/**
 * The selection following the pointer during a drag: each file's icon and name,
 * as macOS draws them, kept at the offset where the drag began.
 */
export function DragImage({ pieces, files, at }: { pieces: ImageSet['piece']; files: readonly FinderFile[]; at: { x: number; y: number } }) {
  return (
    <div className="ggs-drag" style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
      {files.map(file => (
        <div key={file.n} className="ggs-drag-row">
          <span className="ggs-finder-thumb"><img src={pieces[file.n]} alt="" decoding="async" draggable={false} /></span>
          <span className="ggs-drag-name">{file.name}</span>
        </div>
      ))}
    </div>
  );
}

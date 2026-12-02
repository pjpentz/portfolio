import { memo } from 'react';
import type { Point } from '@portfolio/demo-engine';
import { target } from '@portfolio/demo-engine/react';
import { FILES, truncateMiddle, type DownloadedFile } from './data.ts';
import { Icon } from './icons.tsx';
import { FINDER } from './script.ts';

/** Rows the window shows: eight whole rows and the top of the ninth. */
const VISIBLE = FILES.slice(0, 9);

function FileIcon({ file }: { file: DownloadedFile }) {
  // Finder previews the PNGs; the URL SVGs are a line of text on transparency.
  return (
    <span className="gb-file-icon">
      {file.kind === 'png' ? <img src={file.capture.src} alt="" draggable={false} decoding="async" /> : <i />}
    </span>
  );
}

/**
 * macOS Finder showing Downloads with all 24 files selected, as in the recording.
 * Targets: finder (the window), grabFile (the second row, where the drag starts).
 */
export const Finder = memo(function Finder({ opacity }: { opacity: number }) {
  return (
    <div className="gb-finder" data-layer="2" style={{ left: FINDER.x, top: FINDER.y, width: FINDER.width, height: FINDER.height, opacity }} {...target('finder')}>
      <div className="gb-finder-titlebar" style={{ height: FINDER.titlebar }}>
        <span className="gb-lights"><i /><i /><i /></span>
        <span className="gb-finder-title">Downloads</span>
        <span className="gb-glass"><Icon name="forward" /></span>
        <span className="gb-glass"><Icon name="finderSearch" /></span>
      </div>
      <div className="gb-finder-header" style={{ height: FINDER.header }}>
        <span>Name</span>
        <span>Size</span>
      </div>
      <div className="gb-finder-rows" style={{ top: FINDER.rowsTop - FINDER.y }}>
        {VISIBLE.map((file, i) => (
          <div key={file.name} className="gb-finder-row" style={{ height: FINDER.row }} {...(i === 1 ? target('grabFile') : {})}>
            <FileIcon file={file} />
            <span className="gb-file-name">{truncateMiddle(file.name)}</span>
            <span className="gb-file-size">{file.size}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

/**
 * The drag image: every selected file's full name, stacked under the cursor
 * where it grabbed the second one, with the count badge. Drawn in world space;
 * the copy badge belongs to the cursor (cursors.ts).
 */
export function DragImage({ cursor, opacity }: { cursor: Point; opacity: number }) {
  // Measured from the recording: names start 90px left of the cursor, which holds
  // the second row; icons sit 17px before the names.
  const left = cursor.x - 107;
  const top = cursor.y - 33;
  return (
    // macOS draws drag images slightly translucent.
    <div className="gb-drag" style={{ left, top, opacity: opacity * 0.9 }}>
      {FILES.map(file => (
        <div key={file.name} className="gb-drag-row">
          <FileIcon file={file} />
          <span className="gb-drag-name">{file.name}</span>
        </div>
      ))}
      <span className="gb-drag-count" style={{ left: 168, top: 70 }}>{FILES.length}</span>
    </div>
  );
}

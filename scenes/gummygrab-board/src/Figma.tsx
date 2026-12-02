import { memo, type CSSProperties } from 'react';
import { mix, type Rect } from '@portfolio/demo-engine';
import { cx, target } from '@portfolio/demo-engine/react';
import { extensionIcon } from '@portfolio/ui-gummygrab';
import { IMPORTED } from './data.ts';
import { Icon, type IconName } from './icons.tsx';
import { PANEL, SELECTION, TOOLBAR } from './script.ts';

const box = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.width, height: r.height });

type Pointer = { hovered: (name: string) => boolean; pressed: (name: string) => boolean };

const TOOLS: IconName[] = ['frame', 'rectangle', 'pen', 'text', 'comment'];

/** Figma UI3's floating toolbar. Target: actions (opens the quick-actions panel). */
export function Toolbar({ open, hovered, pressed }: Pointer & { open: boolean }) {
  return (
    <div className="gb-toolbar" style={box(TOOLBAR)}>
      <span className="gb-tool is-current"><Icon name="move" /></span>
      <span className="gb-caret"><Icon name="caret" /></span>
      {TOOLS.map(name => (
        <span key={name} className="gb-tool-group">
          <span className="gb-tool"><Icon name={name} /></span>
          <span className="gb-caret"><Icon name="caret" /></span>
        </span>
      ))}
      <span
        className={cx('gb-tool', 'gb-actions', open && 'is-open', !open && hovered('actions') && 'is-hover', pressed('actions') && 'is-pressed')}
        {...target('actions', 'pointingHand')}
      >
        <Icon name="actions" />
      </span>
      <span className="gb-divider" />
      <span className="gb-modes">
        <span><Icon name="draw" /></span>
        <span className="is-current"><Icon name="design" /></span>
        <span><Icon name="prototype" /></span>
        <span><Icon name="code" /></span>
      </span>
    </div>
  );
}

const RECENTS: { label: string; icon: IconName }[] = [
  { label: 'Rename layers', icon: 'rename' },
  { label: 'Replace content', icon: 'replace' },
];
const SUGGESTIONS: { label: string; icon: IconName }[] = [
  { label: 'Remove background', icon: 'removeBackground' },
  { label: 'Boost resolution', icon: 'boost' },
  { label: 'Translate to…', icon: 'translate' },
  { label: 'Rewrite this…', icon: 'rewrite' },
];

/**
 * Figma's quick-actions panel as it opens with a selection: search, tabs, then
 * GummyGrab first under Recents and keyboard-highlighted. The panel scrolls, so
 * its last row is cut off. Target: action:GummyGrab.
 */
export function ActionsPanel({ progress, caret }: { progress: number; caret: boolean }) {
  return (
    <div className="gb-panel" data-layer="1" style={{ ...box(PANEL), opacity: progress, transform: `translateY(${mix(8, 0, progress)}px)` }}>
      <div className="gb-search">
        <Icon name="search" />
        <span className="gb-placeholder">
          {caret && <i className="gb-text-caret" />}
          Search
        </span>
        <Icon name="imageSearch" className="gb-search-image" />
      </div>
      <div className="gb-tabs">
        <span className="is-current">All</span>
        <span>Assets</span>
        <span>Plugins &amp; widgets</span>
      </div>
      <div className="gb-group">Recents</div>
      <div className="gb-action is-active" {...target('action:GummyGrab', 'pointingHand')}>
        <img src={extensionIcon} width={20} height={20} alt="" draggable={false} />
        GummyGrab
      </div>
      {RECENTS.map(item => <div key={item.label} className="gb-action"><Icon name={item.icon} />{item.label}</div>)}
      <div className="gb-group">Suggestions</div>
      {SUGGESTIONS.map(item => <div key={item.label} className="gb-action"><Icon name={item.icon} />{item.label}</div>)}
    </div>
  );
}

/**
 * The dropped files in Figma's import grid. `outlined` is a bitmask of the items
 * showing a selection outline: under a marquee, or all of them once selected.
 */
export const ImportGrid = memo(function ImportGrid({ opacity, outlined }: { opacity: number; outlined: number }) {
  return (
    <div className="gb-import" style={{ opacity, visibility: opacity > 0 ? 'visible' : 'hidden' }}>
      {IMPORTED.map((item, i) => {
        const on = (outlined & (1 << i)) !== 0;
        return item.file.kind === 'png' ? (
          <img key={item.file.name} className={cx('gb-import-shot', on && 'is-outlined')} src={item.file.capture.src} alt="" draggable={false} decoding="async" style={box(item)} />
        ) : (
          // At 3.1% Figma draws each URL SVG as three blue dots.
          <span key={item.file.name} className={cx('gb-import-svg', on && 'is-outlined')} style={box(item)}><i /><i /><i /></span>
        );
      })}
    </div>
  );
});

/** Items whose bounds touch the marquee, as a bitmask in IMPORTED order. */
export function touching(marquee: Rect | null): number {
  if (!marquee) return 0;
  let mask = 0;
  IMPORTED.forEach((item, i) => {
    const hit = item.x <= marquee.x + marquee.width && item.x + item.width >= marquee.x && item.y <= marquee.y + marquee.height && item.y + item.height >= marquee.y;
    if (hit) mask |= 1 << i;
  });
  return mask;
}

export const ALL_IMPORTED = (1 << IMPORTED.length) - 1;

/** The multi-selection: bounds, corner handles and the size label. */
export function Selection() {
  return (
    <div className="gb-selection" style={box(SELECTION)}>
      <i className="gb-handle" style={{ left: 0, top: 0 }} />
      <i className="gb-handle" style={{ left: '100%', top: 0 }} />
      <i className="gb-handle" style={{ left: 0, top: '100%' }} />
      <i className="gb-handle" style={{ left: '100%', top: '100%' }} />
      <span className="gb-size">9440 × 9455</span>
    </div>
  );
}

export function Marquee({ rect }: { rect: Rect }) {
  return <div className="gb-marquee" style={box(rect)} />;
}

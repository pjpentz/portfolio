import { memo, type CSSProperties, type ReactNode } from 'react';
import type { Point, Rect, View } from '@portfolio/demo-engine';
import { cx, target } from '@portfolio/demo-engine/react';
import { extensionIcon } from '@portfolio/ui-gummygrab';
import type { ImageSet } from './assets.ts';
import { BoltIcon, CameraIcon, LineIcon } from './icons.tsx';
import { DROP_GRID, DROP_ORIGIN, GOFULLPAGE, LABEL, PIECES, STACK, stackedHeight } from './script.ts';

/** Where the dropped pieces sit: Figma's grid at their pixel size, or the plugin's stack. */
export type PieceLayout = 'grid' | 'stacked';

/** Each piece's rectangle on the canvas, in Finder's order. */
export function pieceRects(layout: PieceLayout): Rect[] {
  if (layout === 'grid') {
    return PIECES.map((p, i) => ({
      x: DROP_ORIGIN.x + (i % DROP_GRID.columns) * (DROP_GRID.cell.width + DROP_GRID.gap),
      y: DROP_ORIGIN.y + Math.floor(i / DROP_GRID.columns) * (DROP_GRID.cell.height + DROP_GRID.gap),
      width: DROP_GRID.cell.width,
      height: p.height,
    }));
  }
  // Stacked by sort number, top of the page first.
  const rects: Rect[] = [];
  let y = STACK.y;
  for (const n of [1, 2, 3, 4, 5]) {
    const height = stackedHeight(PIECES.find(p => p.n === n)?.height ?? 0);
    rects[PIECES.findIndex(p => p.n === n)] = { x: STACK.x, y, width: STACK.width, height };
    y += height;
  }
  return rects;
}

type Props = {
  /** The screenshots on the canvas, in the stage's theme. */
  images: ImageSet;
  /** Figma is the active app: colored traffic lights. */
  active: boolean;
  /** Figma's viewport: screen = canvas * scale + (x, y), from the canvas's top-left. */
  viewport: View;
  /** The pieces once dropped, and how they are laid out. */
  pieces?: PieceLayout;
  /** The pieces are selected. */
  selected: boolean;
  /** Files are being dragged over the canvas: the drop cursor shows. */
  dropping: boolean;
  /** Points the cursor aims at, in canvas screen pixels. */
  spots: { drop: Point; canvas: Point; pinch: Point };
  /** Quick actions (⌘K), above the canvas. */
  actions?: ReactNode;
  /** The plugin's closing message, 0..1 opacity. */
  toast: number;
  style?: CSSProperties;
  /** Skip images, e.g. while the engine measures targets. */
  bare?: boolean;
};

/**
 * Figma's desktop window with its UI hidden (⌘\), as in the recording and Patrick's
 * screenshot: the tab bar, then the canvas. Canvas content scales with Figma's
 * zoom; selection outlines and the toast stay at screen size, as Figma draws them.
 *
 * Cursor targets: figmaCanvas, dropSpot, canvasSpot, pinchSpot.
 */
export function FigmaWindow({ images, active, viewport, pieces, selected, dropping, spots, actions, toast, style, bare = false }: Props) {
  const screen = (r: Rect): Rect => ({ x: r.x * viewport.scale + viewport.x, y: r.y * viewport.scale + viewport.y, width: r.width * viewport.scale, height: r.height * viewport.scale });
  const rects = pieces ? pieceRects(pieces) : [];
  const bounds = rects.length ? union(rects.map(screen)) : undefined;
  return (
    <div className="ggs-figma" style={style}>
      <TabBar active={active} />
      <div className="ggs-figma-canvas" {...target('figmaCanvas', dropping ? 'dragCopy' : undefined)}>
        <div className="ggs-figma-content" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})` }}>
          <Labels />
          {!bare && <img className="ggs-figma-image is-figma-scaled" src={images.goFullPage} alt="" decoding="async" draggable={false} style={place(GOFULLPAGE)} />}
          {!bare && pieces && rects.map((rect, i) => {
            const n = PIECES[i]?.n ?? 1;
            return <img key={n} className="ggs-figma-image is-cover" src={images.piece[n]} alt="" decoding="async" draggable={false} style={place(rect)} />;
          })}
        </div>
        {selected && rects.map((rect, i) => <span key={i} className="ggs-figma-outline" style={place(screen(rect))} />)}
        {selected && bounds && <Handles rect={bounds} />}
        <span className="ggs-spot" style={spot(spots.drop)} {...target('dropSpot')} />
        <span className="ggs-spot" style={spot(spots.canvas)} {...target('canvasSpot')} />
        <span className="ggs-spot" style={spot(spots.pinch)} {...target('pinchSpot')} />
        {actions}
        {toast > 0 && <div className="ggs-figma-toast" style={{ opacity: toast }}>🎉 Sweet success!</div>}
      </div>
    </div>
  );
}

/** Figma's tab bar, measured from Patrick's screenshot: home, one file tab, new tab, and the panel button. */
const TabBar = memo(function TabBar({ active }: { active: boolean }) {
  return (
    <div className="ggs-figma-tabs">
      <span className="ggs-figma-cell ggs-figma-lights"><span className={cx('ggs-lights', 'is-large', active && 'is-active')}><i /><i /><i /></span></span>
      <span className="ggs-figma-cell ggs-figma-home"><LineIcon name="house" size={16} strokeWidth={1.5} /></span>
      <span className="ggs-figma-cell ggs-figma-tab">
        <span className="ggs-figma-file"><LineIcon name="penTool" size={16} strokeWidth={1.5} /></span>
        <span className="ggs-figma-title">Long shots</span>
        <LineIcon name="close" size={16} strokeWidth={1.25} />
      </span>
      <span className="ggs-figma-new"><LineIcon name="plus" size={16} strokeWidth={1.25} /></span>
      <span className="ggs-figma-cell ggs-figma-panel"><LineIcon name="panel" size={16} strokeWidth={1.25} /></span>
    </div>
  );
});

/** Patrick's labels above each shot, part of his comparison canvas. */
const Labels = memo(function Labels() {
  const label = (x: number, icon: ReactNode, name: string) => (
    <div className="ggs-figma-label" style={{ left: x, top: LABEL.top, width: GOFULLPAGE.width }}>
      {icon}
      <span>{name}</span>
    </div>
  );
  return (
    <>
      {label(GOFULLPAGE.x, <span className="ggs-figma-camera"><CameraIcon size={32} /></span>, 'GoFullPage')}
      {label(STACK.x, <img src={extensionIcon} width={32} height={32} alt="" draggable={false} />, 'GummyGrab')}
    </>
  );
});

function Handles({ rect }: { rect: Rect }) {
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;
  return (
    <>
      <span className="ggs-figma-bounds" style={place(rect)} />
      {corners.map(([cx, cy]) => <span key={`${cx}${cy}`} className="ggs-figma-handle" style={{ left: rect.x + rect.width * cx, top: rect.y + rect.height * cy }} />)}
    </>
  );
}

type QuickActionsProps = { opacity: number; caret: boolean; hovered: (name: string) => boolean };

/**
 * Figma's Quick actions (⌘K) with Patrick's recents, at real size. The first
 * result is highlighted for the keyboard, so GummyGrab is lit from the start.
 *
 * Cursor targets: quickActions, action:<name>.
 */
export function QuickActions({ opacity, caret, hovered }: QuickActionsProps) {
  const row = (name: string, icon: ReactNode, label: ReactNode, highlighted = false) => (
    <div className={cx('ggs-action', (highlighted || hovered(`action:${name}`)) && 'is-highlighted')} {...target(`action:${name}`, 'pointingHand')}>
      <span className="ggs-action-icon">{icon}</span>
      <span>{label}</span>
    </div>
  );
  return (
    <div className="ggs-actions" data-layer="2" data-modal="" style={{ opacity }} {...target('quickActions')}>
      <div className="ggs-actions-search">
        <LineIcon name="search" size={20} />
        <span className="ggs-actions-input"><i className="ggs-caret" style={{ opacity: caret ? 1 : 0 }} />Search</span>
        <LineIcon name="imageSearch" size={20} />
      </div>
      <div className="ggs-actions-tabs"><span className="is-selected">All</span><span>Assets</span><span>Plugins &amp; widgets</span></div>
      <div className="ggs-actions-heading">Recents</div>
      {row('GummyGrab', <img src={extensionIcon} width={20} height={20} alt="" draggable={false} />, 'GummyGrab', true)}
      {row('QuickSection', <span className="ggs-action-quick"><LineIcon name="quickSection" size={20} /><BoltIcon size={10} /></span>, <>Quick Section<span className="ggs-action-sep">›</span>Horizontal header</>)}
      {row('ManyPaster', <span className="ggs-action-tile">T</span>, 'Many Paster')}
      <div className="ggs-actions-heading">Suggestions</div>
      {row('RemoveBackground', <LineIcon name="removeBackground" size={20} />, 'Remove background')}
      {row('BoostResolution', <LineIcon name="boost" size={20} />, 'Boost resolution')}
    </div>
  );
}

const place = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.width, height: r.height });
const spot = (p: Point): CSSProperties => ({ left: p.x - 2, top: p.y - 2 });

function union(rects: Rect[]): Rect {
  const x = Math.min(...rects.map(r => r.x));
  const y = Math.min(...rects.map(r => r.y));
  return { x, y, width: Math.max(...rects.map(r => r.x + r.width)) - x, height: Math.max(...rects.map(r => r.y + r.height)) - y };
}

import { memo, type CSSProperties } from 'react';
import type { ImageSet } from './assets.ts';

/** Height of each piece at 1x, top to bottom of the page. */
const PAGE = [1, 2, 3, 4, 5].map(n => ({ n: n as 1 | 2 | 3 | 4 | 5, height: n === 5 ? 23.5 : 2048 }));
export const PAGE_HEIGHT = PAGE.reduce((sum, p) => sum + p.height, 0);

type Props = {
  /** The captured pieces, in the stage's theme. */
  pieces: ImageSet['piece'];
  /** Page scroll offset, in page pixels. */
  scroll: number;
  /** Visible page height under the title bar. */
  viewport: number;
  style?: CSSProperties;
  /** Skip the page images, e.g. while the engine measures targets. */
  bare?: boolean;
};

/**
 * The narrow popup window Chrome opens for captures under 500px wide. Its page
 * is GummyGrab's own capture, stacked, so the window shows exactly what was
 * captured: the sticky header only on the first screen, as GummyGrab hides it
 * after that.
 */
export function CaptureWindow({ pieces, scroll, viewport, style, bare = false }: Props) {
  return (
    <div className="ggs-capture-window" style={style}>
      <div className="ggs-capture-title">
        <span className="ggs-lights is-active"><i /><i /><i /></span>
        <span>v0 by Vercel - Build Full-Stack Web…</span>
      </div>
      <div className="ggs-capture-page" style={{ height: viewport }}>
        {!bare && <Page pieces={pieces} scroll={scroll} viewport={viewport} />}
      </div>
    </div>
  );
}

const Page = memo(function Page({ pieces, scroll, viewport }: { pieces: ImageSet['piece']; scroll: number; viewport: number }) {
  let top = 0;
  return (
    <div style={{ transform: `translateY(${-scroll}px)` }}>
      {PAGE.map(p => {
        const y = top;
        top += p.height;
        // Only the pieces in view.
        if (y > scroll + viewport || y + p.height < scroll) return null;
        return <img key={p.n} src={pieces[p.n]} alt="" decoding="async" draggable={false} width={320} height={p.height} style={{ position: 'absolute', top: y, left: 0 }} />;
      })}
    </div>
  );
});

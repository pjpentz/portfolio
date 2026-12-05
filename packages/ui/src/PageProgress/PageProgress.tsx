import { useLayoutEffect, useRef, type AnimationEvent } from 'react';
import './page-progress.css';

export type PageProgressProps = {
  /** True while a page change waits on the page it opens. */
  pending: boolean;
};

/**
 * A thin bar along the top of the window while a page change is slow to arrive.
 * It shows only once the change has waited the loadingDelay token, so a fast or
 * prefetched page never shows it. Then it grows quickly and slows, never
 * reaching the end, and when the page arrives it fills the rest and fades
 * (page-progress.css). Decorative: the new page's heading takes focus as it
 * arrives (RouteFocus), and a screen reader hears that.
 *
 * The state lives on the element rather than in React, because finishing has to
 * start from wherever the bar has got to, which only the running animation knows.
 */
export function PageProgress({ pending }: PageProgressProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Before paint, so a page that arrives inside a view transition is captured
  // already finishing (the new page's render runs this).
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    if (pending) {
      bar.dataset.state = 'loading';
      return;
    }
    if (bar.dataset.state !== 'loading') return;
    const { opacity, transform } = getComputedStyle(bar);
    // Still waiting out the delay: nothing has shown, so nothing finishes.
    if (Number(opacity) === 0) {
      delete bar.dataset.state;
      return;
    }
    bar.style.setProperty('--page-progress-from', String(scaleX(transform)));
    bar.style.setProperty('--page-progress-opacity', opacity);
    bar.dataset.state = 'done';
  }, [pending]);
  const settle = (event: AnimationEvent<HTMLDivElement>) => {
    const bar = event.currentTarget;
    if (event.animationName !== 'page-progress-out' || bar.dataset.state !== 'done') return;
    delete bar.dataset.state;
    bar.style.removeProperty('--page-progress-from');
    bar.style.removeProperty('--page-progress-opacity');
  };
  return <div ref={ref} className="page-progress" aria-hidden="true" onAnimationEnd={settle} />;
}

/** The horizontal scale in a computed transform: matrix(a, b, c, d, e, f) → a. None is the full width. */
function scaleX(transform: string): number {
  const a = Number(/^matrix\(([^,]+)/.exec(transform)?.[1]);
  return Number.isFinite(a) ? a : 1;
}

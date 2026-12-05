import type { DemoId } from '@portfolio/content';
import { prefetchScene } from './scene-files.ts';

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

/**
 * Each project and Archive page's lead scenes, by path (lead-demos.ts), put in
 * at build time so root.tsx can warm a destination page on hover, focus or
 * touchstart without pulling content/src/projects.ts into the root bundle.
 */
declare const __LEAD_DEMOS__: Readonly<Record<string, readonly DemoId[]>>;

/** Returns the lead scene ids for an internal route, or an empty list if none. */
export function routeDemoIds(to: string): readonly DemoId[] {
  const path = (to.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  return __LEAD_DEMOS__[path] ?? [];
}

/** Any project page: all five share one route module, so warming one warms them all. */
export const PROJECT_PAGE = Object.keys(__LEAD_DEMOS__).find(path => path.startsWith('/work/')) ?? '/work';

/** Save-Data on, or a connection the browser reports as slow-2g. Chromium only; elsewhere false. */
export const isConstrainedNetwork = () => {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  return conn?.saveData === true || conn?.effectiveType === 'slow-2g';
};

/**
 * Warms the HTTP cache for a destination route's lead scenes on navigation
 * intent (hover, focus, or touchstart). Already-fetched files are deduplicated
 * by scene-files.ts, and failures are ignored silently.
 */
export function prefetchRouteScenes(to: string) {
  if (isConstrainedNetwork()) return;
  for (const id of routeDemoIds(to)) {
    void prefetchScene(id, 'low').catch(() => {});
  }
}

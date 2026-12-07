// Coded stills: each demo's opening frame drawn as markup in the prerendered
// page, so a slow connection shows the work with the page instead of waiting
// for the scene's code (render.tsx draws them; still-pages.ts says which).
import { createContext, use, useContext, type ReactNode } from 'react';
import { UNSAFE_FrameworkContext, useLocation, useMatches } from 'react-router';
import type { DemoId } from '@portfolio/content';
import type { DemoStillProps } from '@portfolio/ui';
import { pageKey, type PageStill } from '../still-pages.ts';

// Only the production prerender draws stills: import.meta.env.SSR is false in
// the browser's build, so this import, the scenes and their styles drop out of
// it, and the dev server has no build to cut styles from. Not awaited here: the
// scenes it loads import modules that load this one, so a top-level await
// would wait on itself. PageStills waits for it instead.
const drawing = import.meta.env.SSR && import.meta.env.PROD ? import('./render.tsx') : undefined;
type Drawing = Awaited<NonNullable<typeof drawing>>;

const Stills = createContext<{ stills: readonly PageStill[]; build?: Drawing }>({ stills: [] });

/** Hydration leaves the prerendered styles alone: this object never changes, so React never writes it. */
const KEEP: { __html: string } = { __html: '' };

/**
 * A page whose demos open on coded stills: the page's one block of still
 * styles, then the page. Wrap the page's content inside its <main>, so the
 * block comes after every stylesheet in the head (styles.ts says why). In the
 * browser the block is whatever the page shipped: empty after a page change,
 * where the demos show their image stills, or nothing.
 */
export function PageStills({ stills, hasDemos = false, children }: { stills: readonly PageStill[]; hasDemos?: boolean; children: ReactNode }) {
  // The prerender holds the page until the drawing code has loaded, once.
  const build = drawing && use(drawing);
  const linked = useLinkedStylesheets();
  const { pathname } = useLocation();
  const css = build ? { __html: build.pageStyles(stills, linked, pageKey(pathname)) } : KEEP;
  return (
    <Stills.Provider value={{ stills, build }}>
      {import.meta.env.PROD && (hasDemos || stills.length > 0) && <link rel="preload" href="/scene-files.json" as="fetch" crossOrigin="anonymous" />}
      <style data-stills="" suppressHydrationWarning dangerouslySetInnerHTML={css} />
      {children}
    </Stills.Provider>
  );
}

/**
 * DemoStill's `markup` for a demo on this page: its frame while prerendering,
 * kept as shipped in the browser. Undefined off a stills page and on the dev
 * server, where demos show their image stills.
 */
export function useStillMarkup(demo: DemoId | undefined): DemoStillProps['markup'] {
  const { stills, build } = useContext(Stills);
  const still = demo && stills.find(s => s.demo === demo);
  return still && import.meta.env.PROD ? { html: build?.stillHtml(still) } : undefined;
}

/** The stylesheets the router links for this page, from its manifest. */
function useLinkedStylesheets(): string[] {
  const routes = useContext(UNSAFE_FrameworkContext)?.manifest.routes ?? {};
  return useMatches().flatMap(match => routes[match.id]?.css ?? []);
}

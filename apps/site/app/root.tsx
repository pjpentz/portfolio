import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { isRouteErrorResponse, Link, Links, Meta, Outlet, PrefetchPageLinks, Scripts, ScrollRestoration, UNSAFE_FrameworkContext, useLocation, useMatches, useNavigation, useNavigationType, useResolvedPath, type Location } from 'react-router';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { flags, footer, footerLinks, profile } from '@portfolio/content';
import { AfterHoursRoom, DisplayRail, DisplaySettingsProvider, displaySettingsScript, heroOnScreen, LinkProvider, music, PageProgress, PlaybackCoordinator, receiveHero, releaseHero, setSceneStylesheets, SiteFooter, SiteHeader, SiteMenu, type LinkComponent } from '@portfolio/ui';
import '@portfolio/tokens/fonts.css';
import '@portfolio/tokens/tokens.css';
import './site.css';
import { hasRoomBelow, ROOMS, roomOf } from './after-hours/rooms.ts';
import { isConstrainedNetwork, prefetchRouteScenes, PROJECT_PAGE } from './route-prefetch.ts';
import { sceneLists } from './scene-files.ts';
import { musicLibrary } from './music.ts';
// Dev only: the studio's options link opens the site in a theme, or as touch (options.ts).
import './options.ts';
import type { Route } from './+types/root';
import interLatin from '@portfolio/tokens/fonts/inter-latin.woff2?url';

const settingsScript = displaySettingsScript();

// Music plays this playlist of recorded tracks. Only their URLs: nothing loads until someone presses play.
music.setLibrary(musicLibrary);

// Each scene's stylesheets, from the list of its files (app/scene-files.ts), so
// after a stylesheet fails a demo waits on its own and no other's. Without the
// list, it waits on every failed stylesheet.
setSceneStylesheets(async id => (await sceneLists().catch(() => null))?.[id]?.css);

export const links: Route.LinksFunction = () => [
  // A placeholder icon, the wordmark's initials, until the launch designs the real one.
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  // Inter's Latin file, fetched alongside the stylesheets instead of after them, so
  // text draws in Inter from the first paint rather than swapping from a fallback.
  // Every typeface but Editorial uses it; it's the same file the stylesheet names.
  { rel: 'preload', href: interLatin, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  // The list of each demo's files (app/scene-files.ts), fetched with the page rather
  // than when the first demo nears the screen, so no demo waits a round trip for it.
  // A built site only: the dev server has none.
  ...(import.meta.env.PROD ? [{ rel: 'preload', href: '/scene-files.json', as: 'fetch', crossOrigin: 'anonymous' } as const] : []),
];

/**
 * Portfolio components link through the router, preloading a page's code and
 * its lead demo files on hover, focus, or touchstart. Each move between pages
 * runs as a view transition (site.css): the page cross-fades, an opened home
 * card grows into its project's hero and shrinks back on the way home, and the
 * links at the end of a project step the way their arrows point. While the page
 * a link opens is loading, the link carries data-pending, and the component
 * holds its pressed look, so a click on a slow connection shows which link
 * was clicked; if the wait goes on, the bar at the top says it landed
 * (PageChangeBar).
 */
const SiteLink: LinkComponent = ({ onMouseEnter, onFocus, onTouchStart, ...props }) => {
  const pending = usePendingPage(props.to);
  const warm = <Event,>(handler?: (event: Event) => void) => (event: Event) => {
    prefetchRouteScenes(props.to);
    handler?.(event);
  };
  return <Link prefetch="intent" viewTransition data-pending={pending ? '' : undefined} {...props} onMouseEnter={warm(onMouseEnter)} onFocus={warm(onFocus)} onTouchStart={warm(onTouchStart)} />;
};

const trimSlash = (path: string) => path.replace(/(.)\/+$/, '$1');

/** True while the router is loading the page at `to`. */
function usePendingPage(to: string): boolean {
  const next = useNavigation().location?.pathname;
  const { pathname } = useResolvedPath(to);
  return next !== undefined && trimSlash(next) === trimSlash(pathname);
}

/**
 * Once the first page has loaded and the browser is idle, fetches the project
 * pages' code and stylesheets (about 4.5 KB, shared by all five), so opening a
 * project waits on nothing. Hover prefetch alone can lose that race on a slow
 * connection, and it never fetches the stylesheets the build pulled out of a
 * page's components, which a page change waits for; the router's manifest lists
 * them. Not on a project page, which has them already, or under Save-Data.
 */
function WarmProjectPages() {
  const { pathname } = useLocation();
  const [quiet, setQuiet] = useState(false);
  const routes = useContext(UNSAFE_FrameworkContext)?.manifest.routes ?? {};
  const css = Object.values(routes).find(route => `/${route?.path ?? ''}` === PROJECT_PAGE)?.css ?? [];
  useEffect(() => {
    if (isConstrainedNetwork()) return;
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const whenIdle = () => {
      // Safari has no requestIdleCallback.
      if ('requestIdleCallback' in window) idle = requestIdleCallback(() => setQuiet(true), { timeout: 4000 });
      else timer = setTimeout(() => setQuiet(true), 1000);
    };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { once: true });
    return () => {
      window.removeEventListener('load', whenIdle);
      if (idle !== undefined) cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);
  if (!quiet || pathname.startsWith('/work/')) return null;
  return (
    <>
      <PrefetchPageLinks page={PROJECT_PAGE} />
      {css.map(href => <link key={href} rel="prefetch" as="style" href={href} />)}
    </>
  );
}

/**
 * The bar at the top of the window while a page change waits on its page
 * (PageProgress): any link to another page of the site, and Back and Forward.
 * A fast or prefetched page arrives before it shows. Before the page hydrates,
 * a click is the browser's own page load, with its own indicator.
 */
function PageChangeBar() {
  return <PageProgress pending={useNavigation().state !== 'idle'} />;
}

/** Footer links without an href yet are left out rather than shipped broken. */
const footerIcons = footerLinks.flatMap(link => (link.href ? [{ ...link, href: link.href }] : []));

export function Layout({ children }: { children: ReactNode }) {
  return (
    // The head script may add data-* attributes before hydration.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Restores saved display settings before first paint. Absent while persistence is off. */}
        {settingsScript && <script dangerouslySetInnerHTML={{ __html: settingsScript }} />}
        <Meta />
        <Links />
      </head>
      <body>
        {/* In Layout, not App, so error pages get display settings and router links too. */}
        <DisplaySettingsProvider>
          <LinkProvider component={SiteLink}>
            <PlaybackCoordinator>
              <SkipLink />
              <Chrome>{children}</Chrome>
            </PlaybackCoordinator>
          </LinkProvider>
        </DisplaySettingsProvider>
        <PageChangeBar />
        <ScrollRestoration getKey={scrollKey} />
        <PageArrival />
        <WarmProjectPages />
        <RouteFocus />
        <HistoryTransitions />
        <PageChangeCleanup />
        {/* Vercel's page views and load times: no cookies, and each loads its script from this site's own address. */}
        <Analytics />
        <SpeedInsights />
        <Scripts />
      </body>
    </html>
  );
}

/**
 * The site's chrome around a page: the header, the footer, the display rail and
 * the After hours room. The design system page has its own navigation and
 * settings, so it stands alone, like a product's docs.
 */
function Chrome({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  if (pathname.replace(/\/$/, '') === '/design-system') return children;
  return (
    <>
      <DisplayRail />
      <Sheet>
        <SiteHeader resumeHref={profile.resumePage} linkedinHref={profile.linkedin} menu={<SiteMenu linkedinHref={profile.linkedin} resumeHref={profile.resumePage} />} />
        {children}
        <SiteFooter credit={footer.credit} links={footerIcons} />
      </Sheet>
      {flags.afterHours && <AfterHoursBelow />}
    </>
  );
}

/**
 * The first Tab stop: hidden until focused. It jumps to the page's main, which
 * every page marks as #content, so it works before the page hydrates too.
 */
function SkipLink() {
  return <a className="skip-link type-label-sm" href="#content">Skip to content</a>;
}

/**
 * After a client-side move to another page, focus goes to its heading, so
 * keyboard and screen reader users land on the new page instead of the body.
 * The heading is focusable by script only, never by Tab. Back and forward
 * return focus to the link the visitor left that page by, since
 * ScrollRestoration puts them back beside it. Home and the Archive do that
 * however the visitor comes back, as their scroll does (scrollKey). Focus never
 * scrolls. The first load and in-page hash links keep the browser's own focus.
 */
function RouteFocus() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef(location);
  // History entry key → the page a link took the visitor to from that entry.
  const departures = useRef(new Map<string, string>());
  // Home or an Archive tab → the page a link last took the visitor to from it.
  // Kept for the visit, like the router's scroll positions, so it survives a reload.
  const listDepartures = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    const lists = (listDepartures.current ??= readListDepartures());
    const left = previous.current;
    previous.current = location;
    if (left.pathname === location.pathname) return;
    if (navigationType !== 'POP') {
      departures.current.set(left.key, location.pathname);
      if (isListPage(left.pathname)) {
        lists.set(listKey(left), location.pathname);
        saveListDepartures(lists);
      }
    }
    const main = document.querySelector('main');
    if (!main) return;
    // A link from another page to a hash on a list goes to its target, so focus does too (scrollKey).
    const returning = isListPage(location.pathname) && !(location.hash && navigationType !== 'POP');
    const departedTo = returning ? lists.get(listKey(location)) : navigationType === 'POP' ? departures.current.get(location.key) : undefined;
    const origin = departedTo ? main.querySelector<HTMLElement>(`a[href="${CSS.escape(departedTo)}"]`) : null;
    if (origin) {
      origin.focus({ preventScroll: true });
      return;
    }
    const heading = main.querySelector<HTMLElement>('h1') ?? main;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }, [location, navigationType]);
  return null;
}

const DEPARTURES_KEY = 'portfolio-list-departures';

function readListDepartures() {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(DEPARTURES_KEY) ?? '{}');
    if (saved && typeof saved === 'object') {
      return new Map(Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
    }
  } catch {}
  return new Map<string, string>();
}

function saveListDepartures(departures: Map<string, string>) {
  try {
    sessionStorage.setItem(DEPARTURES_KEY, JSON.stringify(Object.fromEntries(departures)));
  } catch {}
}

/**
 * The page, from the header to the footer, as one sheet. Where After hours waits
 * below, the sheet lifts away at the end to show the room underneath (site.css).
 */
function Sheet({ children }: { children: ReactNode }) {
  const below = useRoomBelow();
  return <div className="site-sheet" data-room-below={below || undefined}>{children}</div>;
}

/**
 * After hours sits below the footer on the home page, the last project and each
 * room's own page: the same room everywhere, with the current room selected.
 */
function AfterHoursBelow() {
  const { pathname } = useLocation();
  if (!useRoomBelow()) return null;
  return <AfterHoursRoom rooms={ROOMS} current={roomOf(pathname)} />;
}

/**
 * Whether After hours sits below this page. Never below a page that wasn't found,
 * even one under /archive/: the static host serves 404.html there, which was
 * prerendered without the room, and the page must hydrate as it was built.
 */
function useRoomBelow() {
  const { pathname } = useLocation();
  const notFound = useMatches().some(match => match.id === 'routes/not-found');
  return !notFound && hasRoomBelow(pathname);
}

/**
 * Three kinds of page change flag the root just before they run: an opened home
 * card grows into its project's hero (ProjectCard), going back home shrinks the
 * hero into its card (HistoryTransitions, PageArrival), and the links at the end
 * of a project step the way their arrows point (ProjectNavigationLink). Once the
 * new page has rendered and its transition has had time to finish, the flags go
 * and no card keeps the hero's name, so the next change runs as usual. A page
 * change that starts sooner clears them first (startPageChange), so it never
 * runs, or is remembered, as the one before.
 */
function PageChangeCleanup() {
  const location = useLocation();
  useEffect(() => {
    const { cardOpening, cardClosing, pageTurn } = document.documentElement.dataset;
    if (cardOpening === undefined && cardClosing === undefined && pageTurn === undefined) return;
    settling = setTimeout(clearPageChange, 1000);
    return () => clearTimeout(settling);
  }, [location.key]);
  return null;
}

let settling: ReturnType<typeof setTimeout> | undefined;

function clearPageChange() {
  const root = document.documentElement;
  delete root.dataset.cardOpening;
  delete root.dataset.cardClosing;
  delete root.dataset.pageTurn;
  releaseHero();
}

/** Every page change starts clean: the last one's flags, and the timer that would clear them later, go now. */
function startPageChange() {
  clearTimeout(settling);
  clearPageChange();
}

type Turn = 'previous' | 'next' | 'up' | 'down';
const REVERSE: Record<Turn, Turn> = { previous: 'next', next: 'previous', up: 'down', down: 'up' };
const isTurn = (value: string | undefined): value is Turn => value !== undefined && Object.hasOwn(REVERSE, value);
const path = (pathname: string) => pathname.replace(/(.)\/$/, '$1');

/**
 * Back and forward replay the page change that made each step. Back across a
 * "next" steps the way "previous" does, back from all work moves the opposite
 * way to "up", and forward steps as it did the first time: each history entry a
 * step arrived at remembers where it came from and which way it went. Back from
 * a project to the home page shrinks the hero into its card while the hero is
 * on screen, and so does a link home from there. Any other move through
 * history keeps the usual page change.
 */
function HistoryTransitions() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const here = useRef({ key: location.key, pathname: path(location.pathname) });
  // History entry key → the step that arrived there.
  const arrivals = useRef(new Map<string, { from: string; turn: Turn }>());
  useEffect(() => {
    const from = here.current.key;
    here.current = { key: location.key, pathname: path(location.pathname) };
    const turn = document.documentElement.dataset.pageTurn;
    if (navigationType === 'PUSH' && from !== location.key && isTurn(turn)) arrivals.current.set(location.key, { from, turn });
  }, [location.key, location.pathname, navigationType]);
  useEffect(() => {
    // Runs before the router's view transition captures the old page.
    const onPop = (event: PopStateEvent) => {
      startPageChange();
      const root = document.documentElement;
      const to = (event.state as { key?: string } | null)?.key ?? 'default';
      const leaving = arrivals.current.get(here.current.key);
      const arriving = arrivals.current.get(to);
      if (leaving?.from === to) root.dataset.pageTurn = REVERSE[leaving.turn];
      else if (arriving?.from === here.current.key) root.dataset.pageTurn = arriving.turn;
      else if (path(window.location.pathname) === '/') closeIntoCard();
    };
    // Home from a project whose hero is on screen: the hero will shrink into its card.
    const closeIntoCard = () => {
      if (here.current.pathname.startsWith('/work/') && heroOnScreen()) document.documentElement.dataset.cardClosing = here.current.pathname;
    };
    // A link click starts a page change before the link's own handler flags it
    // (capture runs first). A link home from the top of a project, the
    // breadcrumb or the logo, shrinks the hero into its card as Back does.
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.origin !== window.location.origin) return;
      startPageChange();
      if (path(link.pathname) === '/' && !link.hash) closeIntoCard();
    };
    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick, true);
    };
  }, []);
  return null;
}

/**
 * Home and the Archive are lists a visitor comes back to, so their scroll is
 * saved by page, with the Archive's tab, rather than by history entry. Any way
 * back, a breadcrumb, the logo or "Back to", opens them where the visitor left
 * them, as Back does. React Router asks for a key both for the page that's
 * showing, to save its scroll, and for the one it's moving to, to restore it.
 */
const LISTS = new Set(['/', '/archive']);
const isListPage = (pathname: string) => LISTS.has(path(pathname));
const listKey = (location: Pick<Location, 'pathname' | 'search'>) => path(location.pathname) + location.search;
let showing: { pathname: string; key: string } | null = null;
// Back and Forward, as opposed to a link, until the page arrives. The router
// reads scroll keys inside its own popstate listener, so this one is added as
// the module loads, before the router exists, and runs first.
let throughHistory = false;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { throughHistory = true; });
function scrollKey(location: Location) {
  const page = path(location.pathname);
  if (!LISTS.has(page)) return location.key;
  // The list on screen is saved by page, even at a hash such as #content.
  if (showing?.key === location.key) return listKey(location);
  // A move within it gets its own key: the logo on the home page starts at the
  // top, another Archive tab stays put, and Skip to content reaches the content.
  if (showing?.pathname === page) return location.key;
  // A link from another page to a hash on a list reaches its target. Back to such an entry returns where the visitor left.
  if (location.hash && !throughHistory) return location.key;
  return listKey(location);
}

/**
 * Runs once a new page has rendered with its scroll restored, before the page
 * change captures it, so it sits after ScrollRestoration. It notes the page
 * that's showing (scrollKey). Going back home with the hero on screen, the card
 * takes the hero's name (receiveHero), unless an arrow's step runs instead.
 */
function PageArrival() {
  const location = useLocation();
  useLayoutEffect(() => {
    showing = { pathname: path(location.pathname), key: location.key };
    throughHistory = false;
    const { cardClosing, pageTurn } = document.documentElement.dataset;
    if (cardClosing && pageTurn === undefined) receiveHero(cardClosing);
  }, [location.pathname, location.key]);
  return null;
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="content" tabIndex={-1} className="site-error">
      <h1 className="type-heading-1">{missing ? 'Page not found' : 'Something went wrong'}</h1>
      <p className="type-lead"><a href="/">Back to the home page</a></p>
    </main>
  );
}

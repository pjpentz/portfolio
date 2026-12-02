import { clamp01, smooth, type Script } from '@portfolio/demo-engine';
import { glide, pillAt, railY, type Page, type Pill } from '@portfolio/ui-simplepractice-redesign';

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

/** Targets that show hover or press in this scene. */
const TARGETS = ['profile-parent', 'rail-inbox'];

type Interaction = { hovered: (target: string) => boolean; pressed: (target: string) => boolean; probing: boolean };

/** What the app shows: its page, how far that page has risen in, the chart, the rail's active background and the quiet total. */
export type AppState = {
  page: Page;
  /** 0..1 while a page rises in. The profile's content is still out when the video opens, and arrives once the window has opened. */
  enter?: number;
  /** 0..1 as the chart's lines sweep through its points. */
  chartIn: number;
  pill: Pill;
  /** 0..1 as the rail's red Inbox total goes quiet. */
  quiet: number;
  hover?: string;
  pressed?: string;
};

/** The app as the video opens, and as the fold fades it back: the shell and Clients' second tier, with Mason's profile still to arrive. */
export const OPENING: AppState = { page: 'profile', enter: 0, chartIn: 0, pill: pillAt(railY('clients')), quiet: 0 };

/**
 * The app at time t. It opens on the shell with Mason's profile still to
 * arrive. Once the window has opened, the profile rises in block by block and
 * its chart draws, a click on the crumb brings in the client list, and
 * Inbox glides the active background down while its sidebar and page rise in
 * and the rail's total goes quiet. The fold fades the app back to the profile.
 * The collage around it and the butterfly are the World's own.
 */
export function productState(s: Script, t: number, { hovered, pressed, probing }: Interaction) {
  const done = (id: string) => s.done(id, t);
  const progress = (id: string) => s.progress(id, t);
  // Once the window has folded back into its field, the app is where the video opens.
  const fresh = done('fold');

  // Profile, then the client list, then Inbox.
  const page: Page = fresh || !done('openList') ? 'profile' : done('openInbox') ? 'inbox' : 'clients';
  // Every page rises in as it arrives, the profile once the window has opened.
  const arriving = page === 'profile' ? (fresh ? 0 : progress('arrive')) : page === 'clients' ? progress('list') : progress('inbox');
  const enter = probing ? undefined : arriving;
  // One even sweep that comes to rest at Today, with no long crawl at the end.
  const chartIn = probing ? 1 : fresh ? 0 : smooth(progress('chart'));
  const pillMove = s.active('pill', t) ? progress('pill') : undefined;
  const pill = pillMove !== undefined ? glide(railY('clients'), railY('inbox'), pillMove) : pillAt(railY(page === 'inbox' ? 'inbox' : 'clients'));
  const quiet = page === 'inbox' ? easeOut(progress('quiet')) : 0;
  // While the window folds, the app fades back to where it opened. Editorial: the product keeps its place.
  const reset = !probing && s.active('fold', t) ? clamp01((progress('fold') - 0.2) / 0.5) : 0;

  const app: AppState = { page, enter, chartIn, pill, quiet, hover: TARGETS.find(hovered), pressed: TARGETS.find(pressed) };
  return { app, reset };
}

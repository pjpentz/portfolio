import { playlist } from '@portfolio/content';
import { CHANNELS, isChannel, type Channel, type Library, type RecordedTrack } from '@portfolio/ui';

// The shipped music's files (tools/music-ship.ts), as the site plays them.
const shipped = import.meta.glob<string>('../../../../content/media/music/*.m4a', { eager: true, query: '?url', import: 'default' });

/** The site's library: its playlist as Lo-fi's tracks, trimmed and encoded, from content/src/playlist.ts. */
export const siteLibrary: Library = {
  lofi: playlist.map(track => ({ id: track.file, title: track.file.replace(/\.m4a$/, ''), src: shipped[`../../../../content/media/music/${track.file}`] ?? '', lufs: track.lufs, scale: track.scale })),
};

/** One take from tools/music-generate.ts, as the studio's dev server lists it. */
export type Take = {
  idea: string;
  channel: Channel;
  take: number;
  file: string;
  prompt: string;
  seconds: number;
  /** A 30-second sketch, made to judge an idea before it gets full takes. */
  sketch?: boolean;
  /** What was cut from the take this edit came from. */
  edit?: string;
  model: string;
  createdAt: string;
  duration: number;
  lufs: number | null;
  peaks: number[];
  /** From tools/music-key.ts; takes measured before it have none. */
  key?: { name: string; scale: number[]; margin: number };
  /** From tools/music-analyze.ts: the cue points, and the key's place on the Camelot wheel. */
  features?: { cueIn: number; cueOut: number; camelot: string; bpm: number };
  url: string;
};

export type Pick = 'keep' | 'cut';
export type Picks = Record<string, Pick>;

/** Which takes the player plays: what the site ships, each channel's curated set, the kept ones, or every take not cut. */
export type Source = 'site' | 'set' | 'kept' | 'all';

/**
 * Each channel's curated set, in play order (.music/set.json): a take's file, or the
 * file with cue points of its own where the measured ones won't do, as when a take
 * has a gap to mix in after.
 */
export type SetEntry = string | { file: string; start?: number; end?: number };
export type Sets = Partial<Record<Channel, SetEntry[]>>;
export const entryFile = (entry: SetEntry) => (typeof entry === 'string' ? entry : entry.file);

export async function loadSets(): Promise<Sets> {
  const res = await fetch('/__studio/music/set');
  return res.ok ? ((await res.json()) as Sets) : {};
}

export async function loadTakes(): Promise<Take[]> {
  const res = await fetch('/__studio/music/takes');
  if (!res.ok) return [];
  const takes = (await res.json()) as Take[];
  return takes.filter(take => isChannel(take.channel)).sort((a, b) => a.file.localeCompare(b.file));
}

export async function loadPicks(): Promise<Picks> {
  const res = await fetch('/__studio/music/picks');
  return res.ok ? ((await res.json()) as Picks) : {};
}

export async function savePick(file: string, pick: Pick | null): Promise<Picks> {
  const res = await fetch('/__studio/music/picks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file, pick }) });
  return (await res.json()) as Picks;
}

/** "Rhodes 2", "Organic sketch 3" or "Guitar 2 edit": the idea's last word and the take's number, until the kept ones get real titles. */
export function takeName(take: Take) {
  const word = take.idea.split('-').slice(1).join(' ');
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}${take.sketch ? ' sketch' : ''} ${take.take}${take.edit ? ' edit' : ''}`;
}

/**
 * The player's library: per channel, its curated set in play order when `source` is
 * "set", otherwise the full takes `source` chooses, in file order.
 * A channel with none plays its sketches instead (the kept ones once any are kept,
 * otherwise all but the cut ones), so Next can step through them with the plucks.
 */
export function libraryOf(takes: Take[], picks: Picks, source: Source, sets: Sets = {}): Library {
  if (source === 'site') return siteLibrary;
  const library: Library = {};
  const chosen = (list: Take[], kept: boolean) => list.filter(take => (kept ? picks[take.file] === 'keep' : picks[take.file] !== 'cut'));
  for (const channel of CHANNELS) {
    const mine = takes.filter(take => take.channel === channel);
    const entries = sets[channel] ?? [];
    const cue = (take: Take) => entries.find(entry => typeof entry !== 'string' && entry.file === take.file) as Exclude<SetEntry, string> | undefined;
    const set = entries.map(entry => mine.find(take => take.file === entryFile(entry))).filter((take): take is Take => take !== undefined);
    const full = chosen(mine.filter(take => !take.sketch), source !== 'all');
    const sketches = mine.filter(take => take.sketch);
    const picked = source === 'set' && set.length > 0 ? set : full.length > 0 ? full : chosen(sketches, sketches.some(take => picks[take.file] === 'keep'));
    // Each track mixes in and out at its cue points, like a DJ's.
    const tracks: RecordedTrack[] = picked.map(take => ({
      id: take.file,
      title: takeName(take),
      src: take.url,
      lufs: take.lufs,
      scale: take.key?.scale,
      start: cue(take)?.start ?? take.features?.cueIn,
      end: cue(take)?.end ?? take.features?.cueOut,
    }));
    if (tracks.length > 0) library[channel] = tracks;
  }
  return library;
}

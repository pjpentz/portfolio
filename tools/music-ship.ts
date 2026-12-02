// Ships the music to the site: each channel's picked takes from .music, trimmed to
// their cue points, encoded as AAC, and listed in content/src/music.ts for the
// player. Needs ffmpeg on PATH. Node 22+.
//
//   node tools/music-ship.ts
//
// The takes live in .music/candidates in the main checkout (tools/music-generate.ts).
// .music/set.json is each channel's curated set, with cue points where a take needs
// its own; tools/music-analyze.ts measured the rest. The site plays two takes a
// channel, for a light site (Patrick, October 21, 2026): SHIP says which, in play
// order, and why the third was left out. To swap one back, change SHIP and run this
// again; it rewrites the files and removes any it no longer ships.
//
// Each take is cut at its cues, with a 50 ms fade at each cut so nothing clicks if
// it's ever heard without a crossfade, and encoded at 128 kbps with its index at the
// front (+faststart), so it starts playing before it has finished downloading. Then
// its loudness is measured again, since the cut changes it a little and the player
// turns every track to −17 LUFS from it. The site loads none of this until someone
// presses play, and then streams one track at a time.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type Channel = 'lofi' | 'ambient' | 'chillstep' | 'house';

/**
 * The takes the site plays, two a channel, in play order: neighbours on the Camelot
 * wheel so every mix sits in key, with different leads, and the steadiest of the
 * three, since this is music to work to. The set's third take stays in .music.
 */
const SHIP: Record<Channel, readonly [string, string]> = {
  // Cut: Synth. Its G major (9B) is two steps round the wheel from Guitar's A major,
  // so only Vibes could sit between them, and it has the biggest build of the three
  // (16 dB). Vibes (keys, D major) and Guitar (A major, the steadiest) mix as neighbours.
  lofi: ['lofi-vibes-01.mp3', 'lofi-guitar-01.mp3'],
  // Cut: Pulse. The heaviest bass and a 14 dB build, the least ambient of the three.
  // Bells (D major) and Piano (A major, the steadiest) are neighbours.
  ambient: ['ambient-bells-01.mp3', 'ambient-piano-01.mp3'],
  // Cut: Piano. The least steady: a 22 dB build, three seconds of gaps, and a near
  // silent stretch its set cue already stopped short of. Guitar (D major) and
  // Strings (B minor) are relative keys.
  chillstep: ['chillstep-guitar-02-edit.mp3', 'chillstep-strings-01.mp3'],
  // Cut: Organic. A two-second gap meant mixing it in 52 s late, leaving 2:26, and it
  // sits between the other two in brightness. Melodic, the brightest and steadiest,
  // and Textured, the darkest, differ most and are relative keys.
  house: ['house-melodic-01.mp3', 'house-textured-01.mp3'],
};

const BITRATE = '128k';
/** Seconds of fade at each cut. */
const EDGE = 0.05;

type SetEntry = string | { file: string; start?: number; end?: number };
type Take = { file: string; duration: number; key?: { scale: number[] }; features?: { cueIn: number; cueOut: number } };

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const main = dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: repo, encoding: 'utf8' }).trim());
const candidates = join(main, '.music', 'candidates');
const sets = JSON.parse(readFileSync(join(main, '.music', 'set.json'), 'utf8')) as Partial<Record<Channel, SetEntry[]>>;
const out = join(repo, 'content', 'media', 'music');
const listFile = join(repo, 'content', 'src', 'music.ts');

// AudioToolbox's AAC on a Mac sounds better at this rate than ffmpeg's own.
const encoder = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).includes(' aac_at ') ? ['-c:a', 'aac_at', '-aac_at_mode', 'cvbr'] : ['-c:a', 'aac'];

mkdirSync(out, { recursive: true });
const shipped: Record<string, { file: string; lufs: number; seconds: number; scale: number[] }[]> = {};
for (const [channel, files] of Object.entries(SHIP) as [Channel, readonly string[]][]) {
  shipped[channel] = files.map(file => {
    const take = JSON.parse(readFileSync(join(candidates, channel, file.replace(/\.mp3$/, '.json')), 'utf8')) as Take;
    const cue = sets[channel]?.find((entry): entry is Exclude<SetEntry, string> => typeof entry !== 'string' && entry.file === file);
    const start = cue?.start ?? take.features?.cueIn ?? 0;
    const end = Math.min(cue?.end ?? take.features?.cueOut ?? take.duration, take.duration);
    const seconds = end - start;
    const name = file.replace(/\.mp3$/, '.m4a');
    const target = join(out, name);
    // Cut first and count time from the cut, so the fades sit at the new start and end.
    const filters = [
      `atrim=start=${start.toFixed(3)}:end=${end.toFixed(3)}`, 'asetpts=PTS-STARTPTS',
      ...(start > 0 ? [`afade=t=in:d=${EDGE}`] : []), `afade=t=out:st=${(seconds - EDGE).toFixed(3)}:d=${EDGE}`,
    ].join(',');
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-i', join(candidates, channel, file),
      '-map', '0:a', '-map_metadata', '-1', '-af', filters,
      ...encoder, '-b:a', BITRATE, '-movflags', '+faststart', target,
    ]);
    const lufs = loudness(target);
    console.log(`${channel.padEnd(10)}${name.padEnd(32)}${clock(start)}–${clock(end)}  ${lufs.toFixed(1)} LUFS  ${(size(target) / 1e6).toFixed(1)} MB`);
    return { file: name, lufs, seconds: Math.round(seconds * 10) / 10, scale: take.key?.scale ?? [] };
  });
}

// Anything shipped before and not now goes.
const keep = new Set(Object.values(shipped).flat().map(track => track.file));
for (const name of readdirSync(out)) if (name.endsWith('.m4a') && !keep.has(name)) rmSync(join(out, name));

const total = [...keep].reduce((sum, name) => sum + size(join(out, name)), 0);
console.log(`${keep.size} tracks, ${(total / 1e6).toFixed(1)} MB in content/media/music`);

writeFileSync(listFile, `// The site's recorded music, two takes a channel in play order, generated by
// tools/music-ship.ts from the curated takes in .music. Don't edit by hand: change
// SHIP there and run it again. Each track is a file in content/media/music, with its
// loudness (the player turns it to −17 LUFS), its length in seconds, and the notes
// the headline's plucks use, from its key.

export type MusicTrack = { file: string; lufs: number; seconds: number; scale: readonly number[] };

export const musicTracks: Record<'${Object.keys(SHIP).join("' | '")}', readonly MusicTrack[]> = {
${Object.entries(shipped).map(([channel, tracks]) => `  ${channel}: [\n${tracks.map(t => `    { file: '${t.file}', lufs: ${t.lufs}, seconds: ${t.seconds}, scale: [${t.scale.join(', ')}] },`).join('\n')}\n  ],`).join('\n')}
};
`);
console.log('Wrote content/src/music.ts');

/** Integrated loudness in LUFS, as ffmpeg's EBU R128 meter reads it. */
function loudness(path: string) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' });
  const match = /Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/.exec(run.stderr);
  if (!match?.[1]) throw new Error(`No loudness for ${path}`);
  return Number(match[1]);
}

function size(path: string) {
  return existsSync(path) ? readFileSync(path).byteLength : 0;
}

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

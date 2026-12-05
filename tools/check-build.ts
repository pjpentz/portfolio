// Fails when the built site holds something visitors shouldn't get. Runs after
// every site build (apps/site's `build` script), so a deploy stops too.
//
//   node tools/check-build.ts            check apps/site/build/client
//   node tools/check-build.ts <dir>      check another build
//
// - Private notes: the fact-check lists, draft markers and private paths. Those
//   live in docs/private, never in content/src, which ships in the JavaScript.
// - Music: exactly the playlist's songs (content/src/playlist.ts). The other
//   tracks are for the studio.
// - Each page's stylesheets come before its scripts in the head
//   (apps/site/head-order.ts), so a slow connection paints sooner.
// - No page points at a file:// URL from the machine that built it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stylesheetAfterScripts } from '../apps/site/head-order.ts';
import { playlist } from '../content/src/playlist.ts';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Words that only private notes use, with what each one means. */
export const PRIVATE_MARKERS: { text: string; why: string }[] = [
  { text: 'unconfirmed', why: 'a fact-check list; it goes in docs/private/to-confirm.md' },
  { text: '[confirm]', why: "a draft's unconfirmed claim" },
  { text: 'docs/private', why: 'a path into private material' },
];

const TEXT = new Set(['.html', '.js', '.css', '.json', '.data', '.svg', '.txt', '.xml']);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** A built file's name without Vite's hash: lofi-vibes-01-Dh6gxKKD.m4a → lofi-vibes-01.m4a. */
export const unhashed = (name: string) => name.replace(/-[\w-]{8}(\.[a-z0-9]+)$/, '$1');

export function checkBuild(dir: string): string[] {
  const problems: string[] = [];
  const all = files(dir);
  for (const file of all.filter(path => TEXT.has(extname(path)))) {
    const text = readFileSync(file, 'utf8');
    for (const marker of PRIVATE_MARKERS) {
      if (text.includes(marker.text)) problems.push(`${relative(dir, file)} has "${marker.text}": ${marker.why}.`);
    }
    if (extname(file) === '.html' && stylesheetAfterScripts(text)) problems.push(`${relative(dir, file)} names a stylesheet after a script in its head: a slow connection would paint later (apps/site/head-order.ts).`);
    if (extname(file) === '.html' && text.includes('file://')) problems.push(`${relative(dir, file)} points at a file on the machine that built it, which no visitor can load (a coded still's image? apps/site/app/still-markup/render.tsx).`);
  }
  if (!all.some(path => path === join(dir, 'scene-files.json'))) problems.push('scene-files.json is missing: demos would run without fetching their files first (apps/site/scene-files.ts).');
  if (all.some(path => path.includes(`${join(dir, '.vite')}`))) problems.push("Vite's manifest (.vite) ships; scene-files.ts should delete it.");
  const songs = all.filter(path => extname(path) === '.m4a').map(path => unhashed(path.split('/').pop() ?? ''));
  const wanted = playlist.map(track => track.file);
  for (const song of songs) if (!wanted.includes(song)) problems.push(`${song} ships, but it isn't in the playlist (content/src/playlist.ts).`);
  for (const song of wanted) if (!songs.includes(song)) problems.push(`${song} is in the playlist, but the build doesn't have it.`);
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? join(root, 'apps/site/build/client'));
  const problems = checkBuild(dir);
  if (problems.length) {
    console.error(`The site build has ${problems.length} problem${problems.length === 1 ? '' : 's'}:\n${problems.map(p => `  ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log('Build check: no private notes, only the playlist\'s music, stylesheets ahead of scripts, and no build-machine files.');
}

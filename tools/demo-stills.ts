// Captures what a page shows in a demo's place until the scene's code arrives,
// so a slow connection sees the work at once instead of an empty card. Run it
// again whenever a demo's opening frame changes, a page gains or loses a demo,
// or a still's text changes.
//
//   pnpm studio                         in one terminal (or --studio <url>)
//   node tools/demo-stills.ts           in another
//
// Two kinds of files, all in content/media/stills:
//
// Each project hero's opening frame as an image, for a page reached by a link
// inside the site, where the page's code draws it. For each hero it asks the
// studio's ?view=still for when each place opens (home card, project page,
// reduced motion) and how the camera frames it, draws those moments in light
// and dark, with shadows drawn for a phone's card and a larger one, encodes
// them as AVIF, and writes apps/site/app/stills.ts, which DemoStill uses to
// place the image exactly where the camera would. Moments that draw the same
// picture share one file.
//
// What a prerendered page's coded stills (apps/site/app/still-markup) can't
// draw from their code. A <canvas> can't be markup, so each one in a still's
// frame is saved in each theme as <demo>-<ms>ms-<theme>-canvas-<n>.webp, which
// shows until the live canvas draws. A product web font the stills' text uses
// (STILL_FONTS) is cut down to every character of the page's stills that use
// it, as <page>-font-<family>.woff with a .json of what it holds and for which
// stills, which the page carries inline. apps/site/app/still-pages.ts says which demos each page
// opens with. The build warns when a page shows a character its font file
// lacks, and when a canvas picture is missing, which drops that coded still to
// its image or to none.
//
// Needs Chrome, ffmpeg with libaom and libwebp, and HarfBuzz's hb-subset
// (tools/still-font.ts).
//
//   node tools/demo-stills.ts --only gummygrab-hero     one demo's files, and the fonts of pages that show it
//   node tools/demo-stills.ts --coded-only              the coded stills' files alone; stills.ts unchanged
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stillPages, pageKey, type PageStill } from '../apps/site/app/still-pages.ts';
import { archive } from '../content/src/archive.ts';
import { flags } from '../content/src/flags.ts';
import { projects } from '../content/src/projects.ts';
import { launchChrome } from './chrome.ts';
import { subsetWoff } from './still-font.ts';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const studio = process.argv.includes('--studio') ? process.argv[process.argv.indexOf('--studio') + 1] : 'http://127.0.0.1:5180';
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1]?.split(',').filter(Boolean) : undefined;
const codedOnly = process.argv.includes('--coded-only');
const outDir = join(root, 'content/media/stills');
const dataFile = join(root, 'apps/site/app/stills.ts');
const THEMES = ['light', 'dark'] as const;
/** Cards the hairlines and shadows are drawn for; see STILL_CARDS in apps/studio/src/still/StillView.tsx. */
const CARDS = { small: 358, large: 768 } as const;

type Rect = { x: number; y: number; width: number; height: number };
type Frame = { shot: { rect: Rect; scale: number; pad: number; align: { x: number; y: number } }; crop: Rect; k: number };
type Info = { id: string; size: { width: number; height: number }; moments: { card: number; page: number; reduced: number }; frames: Record<string, Frame> };

const archiveLeads = archive.flatMap(project => {
  const first = project.sections[0]?.blocks[0];
  return first && 'demo' in first ? [first.demo] : [];
});
const allHeroes = [...new Set([...projects.flatMap(project => (project.hero.demo ? [project.hero.demo] : [])), ...archiveLeads])];
const heroes = only ? allHeroes.filter(id => only.includes(id)) : allHeroes;
/** Prerendered pages with coded stills; with --only, the pages that show one of those demos. */
const pages = [...stillPages(projects, archive, flags.afterHours)].filter(([, stills]) => !only || stills.some(still => only.includes(still.demo)));

const chrome = await launchChrome('demo-stills', ['--hide-scrollbars', '--mute-audio']);
const { send, evaluate } = chrome;
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
async function open(url: string, width: number, height: number, deviceScaleFactor = 1) {
  await send('Emulation.setDeviceMetricsOverride', { width: Math.ceil(width), height: Math.ceil(height), deviceScaleFactor, mobile: false });
  await send('Page.navigate', { url });
  for (let i = 0; i < 300; i++) {
    await sleep(100);
    const ready = await evaluate<boolean>("document.readyState === 'complete' && document.body?.dataset.ready !== undefined").catch(() => false);
    if (ready) return;
  }
  throw new Error(`Timed out on ${url}. Is the studio running at ${studio}?`);
}

const key = (t: number) => t.toString();
const fileName = (id: string, t: number, theme: string, card: string) => `${id}-${Math.round(t * 1000)}ms-${theme}-${card}.avif`;

/**
 * Product web fonts a page's coded stills carry inline, by family: one file
 * that holds every weight the product uses (Figtree's Latin 400, Uncut Sans's
 * variable font), and the weight its @font-face gives.
 */
const STILL_FONTS: Record<string, { file: string; weight: string }> = {
  Figtree: { file: 'products/gummygrab/node_modules/@fontsource/figtree/files/figtree-latin-400-normal.woff', weight: '400' },
  'Uncut Sans SP': { file: 'products/offsite/src/fonts/uncut-sans-sp.woff2', weight: '300 700' },
};

/** What one coded still's frame shows: its text, and the first family of each text's font. */
type Seen = { text: string; families: string[] };
const seen = new Map<string, Seen>();
const savedCanvases = new Set<string>();

/**
 * One coded still at one moment in one theme, drawn on a 2x screen so each
 * canvas keeps the 3x backing it has at the camera's zoom there: saves each
 * canvas as WebP and returns the frame's text. Returns the bytes written.
 */
async function captureCoded(demo: string, info: Info, t: string, theme: (typeof THEMES)[number]): Promise<number> {
  const frame = info.frames[t];
  if (!frame) throw new Error(`${demo} has no frame at ${t} s.`);
  const name = `${demo} ${t} ${theme}`;
  if (seen.has(name)) return 0;
  await open(`${studio}/?view=still&scene=${demo}&t=${t}&theme=${theme}&card=${CARDS.large}`, frame.crop.width * frame.k, frame.crop.height * frame.k, 2);
  seen.set(
    name,
    JSON.parse(await evaluate<string>(`(() => {
      const root = document.querySelector('.still-capture');
      const families = new Set();
      for (const el of root.querySelectorAll('*')) if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) families.add(getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim());
      return JSON.stringify({ text: root.textContent, families: [...families] });
    })()`)) as Seen,
  );
  let bytes = 0;
  const pictures = await evaluate<string[]>("[...document.querySelectorAll('.still-capture canvas')].map(canvas => canvas.toDataURL('image/png'))");
  for (const [i, picture] of pictures.entries()) {
    const file = `${demo}-${Math.round(Number(t) * 1000)}ms-${theme}-canvas-${i}.webp`;
    if (savedCanvases.has(file)) continue;
    savedCanvases.add(file);
    const source = join(mkdtempSync(join(tmpdir(), 'demo-stills-canvas-')), `${i}.png`);
    writeFileSync(source, Buffer.from(picture.replace(/^data:image\/png;base64,/, ''), 'base64'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', join(outDir, file)]);
    rmSync(dirname(source), { recursive: true, force: true });
    const size = statSync(join(outDir, file)).size;
    bytes += size;
    console.log(`${file}  ${(size / 1024).toFixed(1)} KB`);
  }
  return bytes;
}

const infos = new Map<string, Info>();
async function infoFor(demo: string, frozen: boolean): Promise<Info> {
  const name = `${demo}${frozen ? ' frozen' : ''}`;
  let info = infos.get(name);
  if (!info) {
    await open(`${studio}/?view=still&scene=${demo}&info=1${frozen ? '&frozen=1' : ''}`, 800, 600);
    info = await evaluate<Info>('window.__still');
    infos.set(name, info);
  }
  return info;
}

/** The moments a coded still draws: where its place opens, and the reduced-motion one (still-markup/render.tsx draws the same). */
const codedMoments = (info: Info, still: PageStill) => [...new Set([key(still.place === 'card' ? info.moments.card : info.moments.page), key(info.moments.reduced)])];

/**
 * A page's coded still files: each still's canvases at its moments, in each
 * theme, then each STILL_FONTS family its stills' text uses, cut down to every
 * character of the stills that use it. Returns the bytes written.
 */
async function saveCodedFiles(path: string, stills: readonly PageStill[]): Promise<number> {
  let bytes = 0;
  const texts: (Seen & { demo: string })[] = [];
  for (const still of stills) {
    const info = await infoFor(still.demo, still.frozen);
    for (const t of codedMoments(info, still)) {
      for (const theme of THEMES) {
        bytes += await captureCoded(still.demo, info, t, theme);
        texts.push({ demo: still.demo, ...(seen.get(`${still.demo} ${t} ${theme}`) as Seen) });
      }
    }
  }
  for (const [family, font] of Object.entries(STILL_FONTS)) {
    // Every character of each still set partly in this family, in every frame
    // and theme the build merges into it. The .json names those stills, and the
    // build checks the font against their text (still-markup/render.tsx), since
    // it can't see which font a character is in.
    const demos = new Set(texts.filter(found => found.families.includes(family)).map(found => found.demo));
    if (!demos.size) continue;
    const text = [...new Set(texts.filter(found => demos.has(found.demo)).map(found => found.text).join(''))].sort().join('');
    const name = `${pageKey(path)}-font-${family.toLowerCase().replace(/\W+/g, '-')}`;
    const woff = subsetWoff(readFileSync(join(root, font.file)), text);
    writeFileSync(join(outDir, `${name}.woff`), woff);
    writeFileSync(join(outDir, `${name}.json`), `${JSON.stringify({ family, weight: font.weight, stills: [...demos], text })}\n`);
    bytes += woff.length;
    console.log(`${name}.woff  ${text.length} characters  ${(woff.length / 1024).toFixed(1)} KB`);
  }
  return bytes;
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  if (!only && !codedOnly) rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const work = mkdtempSync(join(tmpdir(), 'demo-stills-png-'));
  const readExisting = (): Record<string, unknown> => {
    const raw = readFileSync(dataFile, 'utf8');
    const match = /=\s*(\{[\s\S]*\});\s*$/.exec(raw);
    return match?.[1] ? (JSON.parse(match[1]) as Record<string, unknown>) : {};
  };
  const data: Record<string, unknown> = only ? readExisting() : {};
  let total = 0;
  for (const [path, stills] of pages) total += await saveCodedFiles(path, stills);
  for (const id of codedOnly ? [] : heroes) {
    const info = await infoFor(id, false);
    // DemoStill places one frame per <picture>: if reduced-motion rests on a
    // different shot (e.g. offsite-guide), reuse the opening shot so no unused AVIFs ship.
    const pageMoment = key(info.moments.page);
    const reducedMoment = key(info.moments.reduced);
    const sameReduced = JSON.stringify([info.frames[pageMoment]?.shot, info.frames[pageMoment]?.crop]) === JSON.stringify([info.frames[reducedMoment]?.shot, info.frames[reducedMoment]?.crop]);
    const effectiveReduced = sameReduced ? info.moments.reduced : info.moments.page;
    const needed = new Set([key(info.moments.card), pageMoment, key(effectiveReduced)]);
    const activeFrames = Object.fromEntries(Object.entries(info.frames).filter(([t]) => needed.has(t)));
    // One file per picture: moments that draw the same pixels share it.
    const files: Record<string, Record<string, Record<string, string>>> = {};
    for (const theme of THEMES) for (const [card, cardWidth] of Object.entries(CARDS)) {
      const pictures = new Map<string, string>();
      for (const [t, frame] of Object.entries(activeFrames)) {
        const width = frame.crop.width * frame.k;
        const height = frame.crop.height * frame.k;
        await open(`${studio}/?view=still&scene=${id}&t=${t}&theme=${theme}&card=${cardWidth}`, width, height);
        const box = JSON.parse(await evaluate<string>("JSON.stringify(document.querySelector('.still-capture').getBoundingClientRect())")) as Rect;
        const shot = await send<{ data: string }>('Page.captureScreenshot', { format: 'png', clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 } });
        const png = Buffer.from(shot.data, 'base64');
        const hash = createHash('sha1').update(png).digest('hex');
        const name = pictures.get(hash) ?? fileName(id, Number(t), theme, card);
        if (!pictures.has(hash)) {
          pictures.set(hash, name);
          const source = join(work, name.replace('.avif', '.png'));
          writeFileSync(source, png);
          // 4:4:4 and CRF 28: UI text at its full size stays clean on 2x screens.
          execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', '28', '-cpu-used', '4', '-pix_fmt', 'yuv444p', join(outDir, name)]);
          const bytes = statSync(join(outDir, name)).size;
          total += bytes;
          console.log(`${name}  ${Math.round(width)} × ${Math.round(height)}  ${(bytes / 1024).toFixed(1)} KB`);
        }
        ((files[t] ??= {})[theme] ??= {})[card] = name;
      }
    }
    data[id] = {
      moments: { card: key(info.moments.card), page: pageMoment, reduced: key(effectiveReduced) },
      frames: Object.fromEntries(Object.entries(activeFrames).map(([t, frame]) => [t, { shot: frame.shot, crop: frame.crop, files: files[t] }])),
    };
  }
  rmSync(work, { recursive: true, force: true });
  if (codedOnly) {
    console.log(`Coded stills' files only, ${(total / 1024).toFixed(1)} KB; stills.ts unchanged.`);
    process.exit(0);
  }
  writeFileSync(dataFile, `// Generated by tools/demo-stills.ts from the studio's ?view=still. Don't edit by hand:
// run the tool again when a hero's opening frame or framing changes.
import type { DemoStillData } from '@portfolio/ui';

export const stillData: Record<string, DemoStillData> = ${JSON.stringify(data, null, 2)};
`);
  console.log(`${readdirSync(outDir).length} images, ${(total / 1024).toFixed(1)} KB; wrote ${relative(root, dataFile)}`);
} finally {
  chrome.close();
}
process.exit(0);

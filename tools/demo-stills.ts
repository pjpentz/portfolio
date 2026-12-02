// Captures each project hero's opening frame as an image the page shows under the
// hero until the scene's code arrives, so a slow connection sees the work at once
// instead of an empty card. Run it again whenever a hero's opening frame changes.
//
//   pnpm studio                         in one terminal (or --studio <url>)
//   node tools/demo-stills.ts           in another
//
// For each hero it asks the studio's ?view=still for when each place opens (home
// card, project page, reduced motion) and how the camera frames it, draws those
// moments in light and dark, with shadows drawn for a phone's card and a larger
// one, with headless Chrome, encodes them as AVIF in
// content/media/stills, and writes apps/site/app/stills.ts, which DemoStill uses
// to place the image exactly where the camera would. Needs Chrome and ffmpeg with
// libaom. Moments that draw the same picture share one file.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projects } from '../content/src/projects.ts';
import { launchChrome } from './chrome.ts';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const studio = process.argv.includes('--studio') ? process.argv[process.argv.indexOf('--studio') + 1] : 'http://127.0.0.1:5180';
const outDir = join(root, 'content/media/stills');
const dataFile = join(root, 'apps/site/app/stills.ts');
const THEMES = ['light', 'dark'] as const;
/** Cards the hairlines and shadows are drawn for; see STILL_CARDS in apps/studio/src/still/StillView.tsx. */
const CARDS = { small: 358, large: 768 } as const;

type Rect = { x: number; y: number; width: number; height: number };
type Frame = { shot: { rect: Rect; scale: number; pad: number; align: { x: number; y: number } }; crop: Rect; k: number };
type Info = { id: string; size: { width: number; height: number }; moments: { card: number; page: number; reduced: number }; frames: Record<string, Frame> };

const heroes = [...new Set(projects.flatMap(project => (project.hero.demo ? [project.hero.demo] : [])))];

const chrome = await launchChrome('demo-stills', ['--hide-scrollbars', '--mute-audio']);
const { send, evaluate } = chrome;
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
async function open(url: string, width: number, height: number) {
  await send('Emulation.setDeviceMetricsOverride', { width: Math.ceil(width), height: Math.ceil(height), deviceScaleFactor: 1, mobile: false });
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

try {
  await send('Page.enable');
  await send('Runtime.enable');
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const work = mkdtempSync(join(tmpdir(), 'demo-stills-png-'));
  const data: Record<string, unknown> = {};
  let total = 0;
  for (const id of heroes) {
    await open(`${studio}/?view=still&scene=${id}&info=1`, 800, 600);
    const info = await evaluate<Info>('window.__still');
    // One file per picture: moments that draw the same pixels share it.
    const files: Record<string, Record<string, Record<string, string>>> = {};
    for (const theme of THEMES) for (const [card, cardWidth] of Object.entries(CARDS)) {
      const seen = new Map<string, string>();
      for (const [t, frame] of Object.entries(info.frames)) {
        const width = frame.crop.width * frame.k;
        const height = frame.crop.height * frame.k;
        await open(`${studio}/?view=still&scene=${id}&t=${t}&theme=${theme}&card=${cardWidth}`, width, height);
        const box = JSON.parse(await evaluate<string>("JSON.stringify(document.querySelector('.still-capture').getBoundingClientRect())")) as Rect;
        const shot = await send<{ data: string }>('Page.captureScreenshot', { format: 'png', clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 } });
        const png = Buffer.from(shot.data, 'base64');
        const hash = createHash('sha1').update(png).digest('hex');
        const name = seen.get(hash) ?? fileName(id, Number(t), theme, card);
        if (!seen.has(hash)) {
          seen.set(hash, name);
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
      moments: { card: key(info.moments.card), page: key(info.moments.page), reduced: key(info.moments.reduced) },
      frames: Object.fromEntries(Object.entries(info.frames).map(([t, frame]) => [t, { shot: frame.shot, crop: frame.crop, files: files[t] }])),
    };
  }
  rmSync(work, { recursive: true, force: true });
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

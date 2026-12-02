// Reads UI geometry from a recording, for tracing icons and measuring layout to the
// half pixel. Needs ffmpeg on PATH. Run with Node 22+. Coordinates are UI pixels;
// the recording is assumed to be at 2x unless --scale says otherwise.
//
//   node tools/ink.ts <video|image> [--t 8.9] spans <x0> <y0> <x1> <y1> [--light]
//     Where ink starts and stops along x inside a region, such as each tool in a toolbar.
//   node tools/ink.ts <video|image> [--t 8.9] runs <cx> <cy> <box> [--cols] [--light]
//     For one icon box centered on (cx, cy): every half-pixel row (or column) with the
//     center and width of each stroke it crosses, in box coordinates. Lines, circles
//     and corners read straight off it; see the skill's tracing-ui.md.
//
// --light reads light ink on a dark ground, such as a white icon on a blue button.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const option = (name: string) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const [value] = args.splice(i, 2).slice(1);
  return value;
};
const flag = (name: string) => {
  const i = args.indexOf(name);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const time = option('--t');
const scale = Number(option('--scale') ?? 2);
const light = flag('--light');
const cols = flag('--cols');
const [input, mode, ...rest] = args;
const numbers = rest.map(Number);
if (!input || (mode !== 'spans' && mode !== 'runs') || numbers.some(Number.isNaN)) {
  console.error('Usage: node tools/ink.ts <video|image> [--t seconds] spans <x0> <y0> <x1> <y1> [--light]\n       node tools/ink.ts <video|image> [--t seconds] runs <cx> <cy> <box> [--cols] [--light]');
  process.exit(1);
}

/** A grayscale crop of the frame, in recording pixels. */
function crop(x: number, y: number, w: number, h: number) {
  const out = execFileSync('ffmpeg', [
    '-v', 'error', ...(time ? ['-ss', time] : []), '-i', resolve(input as string), '-frames:v', '1',
    // Gray first: on a 4:2:0 video, crop would round odd offsets down a pixel.
    '-vf', `format=gray,crop=${w}:${h}:${x}:${y}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-',
  ], { maxBuffer: 1 << 26 });
  const background = out[0] ?? 255;
  // Ink as 0..1 against the crop's top-left pixel.
  return { w, h, ink: (i: number, j: number) => Math.max(0, Math.min(1, ((light ? -1 : 1) * (background - (out[j * w + i] ?? background))) / 150)) };
}

const fmt = (n: number) => n.toFixed(2);

if (mode === 'spans') {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = numbers;
  const img = crop(Math.round(x0 * scale), Math.round(y0 * scale), Math.round((x1 - x0) * scale), Math.round((y1 - y0) * scale));
  const spans: string[] = [];
  let start: number | null = null;
  for (let i = 0; i <= img.w; i++) {
    let any = false;
    for (let j = 0; i < img.w && j < img.h && !any; j++) any = img.ink(i, j) > 0.3;
    if (any && start === null) start = i;
    if (!any && start !== null) {
      const a = x0 + start / scale, b = x0 + i / scale;
      spans.push(`${fmt(a)}–${fmt(b)} (center ${fmt((a + b) / 2)})`);
      start = null;
    }
  }
  console.log(spans.join('\n'));
} else {
  const [cx = 0, cy = 0, box = 24] = numbers;
  const size = Math.round(box * scale);
  const img = crop(Math.round(cx * scale - size / 2), Math.round(cy * scale - size / 2), size, size);
  for (let a = 0; a < size; a++) {
    const strokes: string[] = [];
    let run: { weight: number; moment: number } | null = null;
    for (let b = 0; b <= size; b++) {
      const v = b < size ? (cols ? img.ink(a, b) : img.ink(b, a)) : 0;
      if (v > 0.25) {
        run ??= { weight: 0, moment: 0 };
        run.weight += v;
        run.moment += v * (b + 0.5);
      } else if (run) {
        strokes.push(`${fmt(run.moment / run.weight / scale)}(w${(run.weight / scale).toFixed(1)})`);
        run = null;
      }
    }
    if (strokes.length) console.log(`${cols ? 'x' : 'y'}=${fmt((a + 0.5) / scale)}: ${strokes.join('  ')}`);
  }
}

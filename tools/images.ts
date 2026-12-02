// Exports screenshots shown inside a scene as small AVIF files. Needs ffmpeg with
// libaom on PATH. Run with Node 22+.
//
//   node tools/images.ts <manifest.json>
//
// The manifest lists { "width": 800, "images": [{ "from": "<source.png>", "to": "<out.avif>" }] },
// with paths relative to the manifest. Pick the width from the largest size the
// scene ever shows an image, times two for 2x screens.
//
// Any image can override the defaults:
//   width   its own export width, e.g. full size for one the camera zooms into
//   crf     lower is sharper and larger; 32 by default, 20 is close to lossless for UI
//   chroma  "444" keeps colored edges exact, for images shown near or above 100%
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

type Image = { from: string; to: string; width?: number; crf?: number; chroma?: '420' | '444' };
type Manifest = { width: number; crf?: number; images: Image[] };

const [manifestArg] = process.argv.slice(2);
if (!manifestArg) {
  console.error('Usage: node tools/images.ts <manifest.json>');
  process.exit(1);
}
const manifestPath = resolve(manifestArg);
const base = dirname(manifestPath);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest;

let total = 0;
for (const image of manifest.images) {
  const from = resolve(base, image.from);
  const to = resolve(base, image.to);
  mkdirSync(dirname(to), { recursive: true });
  // CRF 32 keeps small UI text clean at 2x; 4:2:0 costs nothing visible on screenshots
  // shown below their full size.
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', from,
    '-vf', `scale=${image.width ?? manifest.width}:-2:flags=lanczos`,
    '-c:v', 'libaom-av1', '-still-picture', '1',
    '-crf', String(image.crf ?? manifest.crf ?? 32), '-cpu-used', '4',
    '-pix_fmt', image.chroma === '444' ? 'yuv444p' : 'yuv420p',
    to,
  ]);
  const bytes = statSync(to).size;
  total += bytes;
  console.log(`${relative(process.cwd(), to)}  ${(bytes / 1024).toFixed(1)} KB`);
}
console.log(`${manifest.images.length} images, ${(total / 1024).toFixed(1)} KB`);

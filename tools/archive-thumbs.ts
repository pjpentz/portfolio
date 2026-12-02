// Makes the Archive list's thumbnails: one small file per project, drawn at the
// size the list shows it on a 2x screen, and content/src/archive-thumbs.ts, which
// the list reads. Run it again when a project's lead image or its `thumbnail`
// changes. Needs ffmpeg with libaom and libwebp. Run with Node 22+.
//
//   node tools/archive-thumbs.ts
//
// The list shows a thumbnail at most 112 × 80 px inside its card. A screenshot of
// 900 to 2300 px squeezed into that shimmers as the hover scales it, and the
// browser redraws it sharper once the scale settles, a visible flicker (Patrick,
// December 1, 2026). Files made at the size they're shown leave the browser
// almost nothing to resample. Each project's `thumbnail` in content/src/archive.ts
// says which image to start from and how it sits in the card.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { archive, type ArchiveThumbFit } from '../content/src/archive.ts';
import { archiveMedia, type ArchiveMedia } from '../content/src/archive-media.ts';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mediaDir = join(root, 'content/media/archive');
const outDir = join(mediaDir, 'thumbs');
const dataFile = join(root, 'content/src/archive-thumbs.ts');

/** Twice the largest the list draws each fit, in px; see .archive-thumb in apps/site/app/after-hours/rooms.css. */
const BOX = { width: 224, height: 160 } as const;
/** A phone is 52% of the card's inner width, 58 px. */
const PHONE_WIDTH = 120;
/** Screens that run off the card are cut a little past its bottom edge, twice the card's 96 px. */
const RUN_OFF_HEIGHT = 192;

const probe = (file: string) => {
  const [width, height, format] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,pix_fmt', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim().split(',');
  return { width: Number(width), height: Number(height), alpha: /a/.test((format ?? '').replace('gray', '')) };
};

/** The screens' corner radius, 2 px drawn at 2x; the list rounds single images with CSS, a set's screens here. */
const RADIUS = 4;

type Rect = { x0: number; y0: number; x1: number; y1: number };

/**
 * Where each screen of a set really sits in its file, in the file's pixels. The
 * set's numbers can be a pixel or so off the export (spapp-01 is 1792 × 637
 * around a 1784 × 629 set), so each screen's edges are found in the file's alpha,
 * near where the set puts it.
 */
function screenRects(source: string, media: ArchiveMedia, set: NonNullable<ArchiveMedia['set']>): Rect[] {
  const alpha = execFileSync('ffmpeg', ['-v', 'error', '-i', source, '-vf', 'alphaextract', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 256 * 1024 * 1024 });
  const { width, height } = media;
  const offset = { x: (width - set.width) / 2, y: (height - set.height) / 2 };
  const reach = 8 + Math.max(offset.x, offset.y);
  return set.pieces.map(piece => {
    const left = Math.max(0, Math.floor(piece.x + offset.x - reach));
    const top = Math.max(0, Math.floor(piece.y + offset.y - reach));
    const right = Math.min(width, Math.ceil(piece.x + offset.x + piece.width + reach));
    const bottom = Math.min(height, Math.ceil(piece.y + offset.y + piece.height + reach));
    const rect = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        if ((alpha[y * width + x] ?? 0) < 128) continue;
        rect.x0 = Math.min(rect.x0, x);
        rect.y0 = Math.min(rect.y0, y);
        rect.x1 = Math.max(rect.x1, x + 1);
        rect.y1 = Math.max(rect.y1, y + 1);
      }
    }
    if (!Number.isFinite(rect.x0)) throw new Error(`${piece.file} isn't where its set puts it in ${media.file}.`);
    return rect;
  });
}

/**
 * An ffmpeg alpha expression that rounds each screen of a set, drawn `scale` times
 * its size. A pixel in a corner's square keeps the share of it inside the corner's
 * circle, so the curve is smooth. The square reaches a pixel past the screen's
 * edge, so a soft edge row can't show under the curve.
 */
function roundedPieces(rects: Rect[], scale: number): string {
  const corners = rects.flatMap(rect => {
    const [x0, y0, x1, y1] = [rect.x0, rect.y0, rect.x1, rect.y1].map(v => v * scale) as [number, number, number, number];
    return [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]] as const;
  });
  const terms = corners.map(([cx, cy, sx, sy]) => {
    const [left, right] = sx === 1 ? [cx - 1, cx + RADIUS] : [cx - RADIUS, cx + 1];
    const [top, bottom] = sy === 1 ? [cy - 1, cy + RADIUS] : [cy - RADIUS, cy + 1];
    const ox = cx + sx * RADIUS;
    const oy = cy + sy * RADIUS;
    const inside = `gte(X+0.5,${left})*lt(X+0.5,${right})*gte(Y+0.5,${top})*lt(Y+0.5,${bottom})`;
    const cover = `clip(${RADIUS}+0.5-hypot(X+0.5-${ox},Y+0.5-${oy}),0,1)`;
    return `(1-${inside}*(1-${cover}))`;
  });
  return `alpha(X,Y)*${terms.join('*')}`;
}

/** The ffmpeg filter that draws a source for its fit. */
function filterFor(fit: ArchiveThumbFit): string {
  if (fit === 'top') return `scale=${BOX.width}:-2:flags=lanczos,crop=iw:'min(ih,${RUN_OFF_HEIGHT})':0:0`;
  if (fit === 'phone') return `scale=${PHONE_WIDTH}:-2:flags=lanczos,crop=iw:'min(ih,${RUN_OFF_HEIGHT})':0:0`;
  return `scale=${BOX.width}:${BOX.height}:force_original_aspect_ratio=decrease:flags=lanczos`;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const rows: string[] = [];
let total = 0;
for (const project of archive) {
  const lead = project.sections[0]?.blocks[0];
  const leadKey = lead && 'images' in lead ? lead.images[0]?.file : undefined;
  const from = project.thumbnail?.from ?? (leadKey ? archiveMedia[leadKey]?.file : undefined);
  if (!from) throw new Error(`${project.id} has no lead image; give it a thumbnail with \`from\`.`);
  const fit = project.thumbnail?.fit ?? 'contain';
  const source = join(mediaDir, from);
  // See-through sources, such as a set of screens with gaps or a phone's rounded
  // corners, stay see-through as WebP; the rest are AVIF, like the pages' images.
  const { alpha } = probe(source);
  const file = `${project.id}.${alpha ? 'webp' : 'avif'}`;
  const to = join(outDir, file);
  const codec = alpha
    ? ['-c:v', 'libwebp', '-quality', '92', '-pix_fmt', 'yuva420p']
    : ['-c:v', 'libaom-av1', '-still-picture', '1', '-crf', '24', '-cpu-used', '4', '-pix_fmt', 'yuv444p'];
  // A set of screens, flattened into one image, has each screen's corners rounded
  // in the file, since CSS can only round the image's outer edge.
  const media = Object.values(archiveMedia).find(entry => entry.file === from);
  if (media?.set && fit === 'contain') {
    const scratch = mkdtempSync(join(tmpdir(), 'archive-thumbs-'));
    const scaled = join(scratch, 'scaled.png');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, '-vf', `${filterFor(fit)},format=rgba`, '-frames:v', '1', scaled]);
    const scale = probe(scaled).width / media.width;
    const mask = roundedPieces(screenRects(source, media, media.set), scale);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', scaled, '-vf', `geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='${mask}'`, '-frames:v', '1', ...codec, to]);
    rmSync(scratch, { recursive: true, force: true });
  } else {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, '-vf', filterFor(fit), '-frames:v', '1', ...codec, to]);
  }
  const size = probe(to);
  rows.push(`  '${project.id}': { file: 'thumbs/${file}', width: ${size.width}, height: ${size.height}, fit: '${fit}' },`);
  const bytes = statSync(to).size;
  total += bytes;
  console.log(`thumbs/${file}  ${size.width}×${size.height}  ${fit}  ${(bytes / 1024).toFixed(1)} KB`);
}

writeFileSync(dataFile, `// Generated by tools/archive-thumbs.ts. Do not edit by hand: change a project's
// \`thumbnail\` in archive.ts, or its lead image, and run the tool again.
import type { ArchiveThumbFit } from './archive.ts';

/** Each project's thumbnail in the Archive list, by project id: its file in content/media/archive, size and fit. */
export const archiveThumbs: Record<string, { file: string; width: number; height: number; fit: ArchiveThumbFit }> = {
${rows.join('\n')}
};
`);
console.log(`${rows.length} thumbnails, ${(total / 1024).toFixed(1)} KB`);

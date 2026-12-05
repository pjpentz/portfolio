import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { archiveMedia } from '../../../content/src/archive-media.ts';
import { archiveThumbs } from '../../../content/src/archive-thumbs.ts';
import { photos } from '../../../content/src/photos.ts';

// The page reserves each Archive image's space from the size written in
// content/src, and places a set's screens by their x and y. A size that differs
// from the encoded file stretches the image or shifts its neighbors. An encoder
// that rounds an odd height up to an even one leaves an image a pixel off its
// recorded size, so the sizes are checked against the files (December 3, 2026).

const dir = new URL('../../../content/media/archive/', import.meta.url);
const photosDir = new URL('../../../content/media/photos/web/', import.meta.url);

/** Width and height from an AVIF's `ispe` box or a WebP's header. */
function encodedSize(file: string, base: URL = dir): [number, number] {
  const bytes = readFileSync(new URL(file, base));
  if (file.endsWith('.avif')) {
    const at = bytes.indexOf('ispe');
    assert.ok(at > 0, `${file} has no ispe box`);
    return [bytes.readUInt32BE(at + 8), bytes.readUInt32BE(at + 12)];
  }
  assert.ok(file.endsWith('.webp'), `${file} is AVIF or WebP`);
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
  if (chunk === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  assert.equal(chunk, 'VP8L', `${file} has a known WebP chunk`);
  const bits = bytes.readUInt32LE(21);
  return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
}

const images = Object.values(archiveMedia).flatMap(media => [media, ...(media.set?.pieces ?? [])]);

test('every Archive image is the size the page reserves for it', () => {
  const wrong = [...images, ...Object.values(archiveThumbs)]
    .map(image => ({ file: image.file, declared: [image.width, image.height], encoded: encodedSize(image.file) }))
    .filter(image => image.declared.join('x') !== image.encoded.join('x'));
  assert.deepEqual(wrong, []);
});

test('every screen of a set sits inside the set', () => {
  const outside = Object.entries(archiveMedia).flatMap(([id, media]) => {
    const set = media.set;
    if (!set) return [];
    return set.pieces
      .filter(piece => piece.x < 0 || piece.y < 0 || piece.x + piece.width > set.width || piece.y + piece.height > set.height)
      .map(piece => `${id}: ${piece.file}`);
  });
  assert.deepEqual(outside, []);
});

test('every Photos web copy matches the dimensions recorded in content/src/photos.ts', () => {
  const wrong: { file: string; declared: string; encoded: string }[] = [];
  for (const photo of photos) {
    const [w, h] = encodedSize(photo.file, photosDir);
    if (w !== photo.width || h !== photo.height) {
      wrong.push({ file: photo.file, declared: `${photo.width}x${photo.height}`, encoded: `${w}x${h}` });
    }
    if (photo.large) {
      const [lw] = encodedSize(photo.large.file, photosDir);
      if (lw !== photo.large.width) {
        wrong.push({ file: photo.large.file, declared: `${photo.large.width}w`, encoded: `${lw}w` });
      }
    }
  }
  assert.deepEqual(wrong, []);
});

// A product's web font cut down to the characters of a page's coded stills
// (apps/site/app/still-markup): the page carries it inline, so the stills'
// text paints in the product's own font at once rather than in a fallback that
// swaps when the font arrives. tools/demo-stills.ts calls it.
//
// The subsetting is HarfBuzz's hb-subset (brew install harfbuzz), told to keep
// the kerning, every layout feature and the variation data of the glyphs it
// keeps, so the text sets exactly as it does in the full font. hb-subset reads and
// writes TrueType; the products ship WOFF and WOFF2, so this unwraps them and
// writes WOFF. WOFF is a TrueType file with each table compressed by zlib;
// WOFF2 compresses them all with Brotli, after rewriting the outlines into a
// smaller form (readWoff2 rebuilds them).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync, deflateSync, inflateSync } from 'node:zlib';

type Table = { tag: string; checksum: number; data: Buffer };

/** A WOFF or WOFF2 font cut down to `text`'s characters, as WOFF. */
export function subsetWoff(font: Buffer, text: string): Buffer {
  const work = mkdtempSync(join(tmpdir(), 'still-font-'));
  try {
    const { flavor, tables } = font.readUInt32BE(0) === WOFF2 ? readWoff2(font) : readWoff(font);
    writeFileSync(join(work, 'in.ttf'), writeSfnt(flavor, tables));
    writeFileSync(join(work, 'text.txt'), text);
    // Every layout feature: by default hb-subset drops the stylistic sets,
    // tabular figures and case forms a product's CSS may turn on (Offsite's
    // --os-ss), and the still's text would set differently from the scene's.
    execFileSync('hb-subset', ['--layout-features=*', `--text-file=${join(work, 'text.txt')}`, `--output-file=${join(work, 'out.ttf')}`, join(work, 'in.ttf')]);
    const out = readSfnt(readFileSync(join(work, 'out.ttf')));
    return writeWoff(out.flavor, out.tables);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function readWoff(file: Buffer): { flavor: number; tables: Table[] } {
  if (file.readUInt32BE(0) !== 0x774f4646) throw new Error('Not a WOFF file.');
  const count = file.readUInt16BE(12);
  const tables: Table[] = [];
  for (let i = 0; i < count; i++) {
    const at = 44 + i * 20;
    const offset = file.readUInt32BE(at + 4);
    const compressed = file.readUInt32BE(at + 8);
    const length = file.readUInt32BE(at + 12);
    const raw = file.subarray(offset, offset + compressed);
    tables.push({ tag: file.toString('latin1', at, at + 4), checksum: file.readUInt32BE(at + 16), data: compressed < length ? inflateSync(raw) : Buffer.from(raw) });
  }
  return { flavor: file.readUInt32BE(4), tables };
}

function readSfnt(file: Buffer): { flavor: number; tables: Table[] } {
  const count = file.readUInt16BE(4);
  const tables: Table[] = [];
  for (let i = 0; i < count; i++) {
    const at = 12 + i * 16;
    const offset = file.readUInt32BE(at + 8);
    tables.push({ tag: file.toString('latin1', at, at + 4), checksum: file.readUInt32BE(at + 4), data: file.subarray(offset, offset + file.readUInt32BE(at + 12)) });
  }
  return { flavor: file.readUInt32BE(0), tables };
}

const pad4 = (n: number) => (n + 3) & ~3;

function writeSfnt(flavor: number, tables: Table[]): Buffer {
  const sorted = [...tables].sort((a, b) => (a.tag < b.tag ? -1 : 1));
  const power = 2 ** Math.floor(Math.log2(sorted.length));
  const head = Buffer.alloc(12 + sorted.length * 16);
  head.writeUInt32BE(flavor, 0);
  head.writeUInt16BE(sorted.length, 4);
  head.writeUInt16BE(power * 16, 6);
  head.writeUInt16BE(Math.log2(power), 8);
  head.writeUInt16BE(sorted.length * 16 - power * 16, 10);
  const parts: Buffer[] = [head];
  let offset = head.length;
  sorted.forEach((table, i) => {
    const at = 12 + i * 16;
    head.write(table.tag, at, 'latin1');
    head.writeUInt32BE(table.checksum, at + 4);
    head.writeUInt32BE(offset, at + 8);
    head.writeUInt32BE(table.data.length, at + 12);
    parts.push(table.data, Buffer.alloc(pad4(table.data.length) - table.data.length));
    offset += pad4(table.data.length);
  });
  return Buffer.concat(parts);
}

function writeWoff(flavor: number, tables: Table[]): Buffer {
  const sorted = [...tables].sort((a, b) => (a.tag < b.tag ? -1 : 1));
  const head = Buffer.alloc(44 + sorted.length * 20);
  const parts: Buffer[] = [head];
  let offset = head.length;
  let sfntSize = 12 + sorted.length * 16;
  sorted.forEach((table, i) => {
    const packed = deflateSync(table.data, { level: 9 });
    const data = packed.length < table.data.length ? packed : table.data;
    const at = 44 + i * 20;
    head.write(table.tag, at, 'latin1');
    head.writeUInt32BE(offset, at + 4);
    head.writeUInt32BE(data.length, at + 8);
    head.writeUInt32BE(table.data.length, at + 12);
    head.writeUInt32BE(table.checksum, at + 16);
    parts.push(data, Buffer.alloc(pad4(data.length) - data.length));
    offset += pad4(data.length);
    sfntSize += pad4(table.data.length);
  });
  head.writeUInt32BE(0x774f4646, 0);
  head.writeUInt32BE(flavor, 4);
  head.writeUInt32BE(offset, 8);
  head.writeUInt16BE(sorted.length, 12);
  head.writeUInt32BE(sfntSize, 16);
  head.writeUInt16BE(1, 20);
  return Buffer.concat(parts);
}

const WOFF2 = 0x774f4632;

/** The tags a WOFF2 table directory refers to by number. */
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

/** A cursor over a buffer, for WOFF2's variable-length numbers. */
class Reader {
  at = 0;
  readonly data: Buffer;
  constructor(data: Buffer) {
    this.data = data;
  }
  u8 = () => this.data.readUInt8(this.at++);
  u16 = () => ((this.at += 2), this.data.readUInt16BE(this.at - 2));
  i16 = () => ((this.at += 2), this.data.readInt16BE(this.at - 2));
  u32 = () => ((this.at += 4), this.data.readUInt32BE(this.at - 4));
  bytes = (n: number) => ((this.at += n), this.data.subarray(this.at - n, this.at));
  /** UIntBase128: seven bits a byte, high bit set while more follow. */
  base128 = () => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = this.u8();
      if (i === 0 && byte === 0x80) throw new Error('WOFF2: a number starts with a zero byte.');
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error('WOFF2: a number runs past five bytes.');
  };
  /** 255UInt16: one byte for small values, codes 253 to 255 for larger ones. */
  u255 = () => {
    const code = this.u8();
    if (code === 253) return this.u16();
    if (code === 255) return this.u8() + 253;
    if (code === 254) return this.u8() + 506;
    return code;
  };
}

/** The tables of a WOFF2 font, as TrueType tables. Doesn't read font collections. */
export function readWoff2(file: Buffer): { flavor: number; tables: Table[] } {
  const head = new Reader(file);
  if (head.u32() !== WOFF2) throw new Error('Not a WOFF2 file.');
  const flavor = head.u32();
  if (flavor === 0x74746366) throw new Error('WOFF2 font collections aren\'t supported.');
  head.u32();
  const count = head.u16();
  head.at = 20;
  const compressed = head.u32();
  head.at = 48;
  const entries = Array.from({ length: count }, () => {
    const flags = head.u8();
    const tag = (flags & 63) === 63 ? file.toString('latin1', head.at, (head.at += 4)) : (KNOWN[flags & 63] as string);
    const version = flags >> 6;
    const length = head.base128();
    // glyf and loca are transformed unless version 3; any other table only when its version isn't 0.
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    return { tag, version, length, stored: transformed ? head.base128() : length, transformed };
  });
  const stream = brotliDecompressSync(file.subarray(head.at, head.at + compressed));
  const raw = new Map<string, Buffer>();
  let offset = 0;
  for (const entry of entries) {
    raw.set(entry.tag, stream.subarray(offset, offset + entry.stored));
    offset += entry.stored;
  }
  const out = new Map<string, Buffer>();
  const glyf = entries.find(entry => entry.tag === 'glyf');
  let xMins: number[] | undefined;
  if (glyf?.transformed) {
    if (glyf.version !== 0) throw new Error(`WOFF2: glyf transform ${glyf.version} isn't defined.`);
    const rebuilt = rebuildGlyf(raw.get('glyf') as Buffer);
    out.set('glyf', rebuilt.glyf);
    out.set('loca', rebuilt.loca);
    xMins = rebuilt.xMins;
  }
  for (const entry of entries) {
    if (out.has(entry.tag)) continue;
    const data = raw.get(entry.tag) as Buffer;
    if (!entry.transformed) out.set(entry.tag, data);
    else if (entry.tag === 'hmtx' && entry.version === 1) out.set('hmtx', rebuildHmtx(data, raw.get('hhea') as Buffer, raw.get('maxp') as Buffer, xMins));
    else throw new Error(`WOFF2: ${entry.tag} transform ${entry.version} isn't supported.`);
  }
  const tables = entries.map(entry => {
    const data = out.get(entry.tag) as Buffer;
    // Rebuilt outlines may encode a little differently from the original; every other table comes out exact.
    if (entry.tag !== 'glyf' && data.length !== entry.length) throw new Error(`WOFF2: ${entry.tag} came out ${data.length} bytes, not ${entry.length}.`);
    return { tag: entry.tag, checksum: checksum(data), data };
  });
  return { flavor, tables };
}

/** The glyf and loca tables from WOFF2's transformed glyf, and each glyph's xMin for hmtx. */
function rebuildGlyf(data: Buffer): { glyf: Buffer; loca: Buffer; xMins: number[] } {
  const header = new Reader(data);
  header.u16();
  const options = header.u16();
  const glyphs = header.u16();
  const indexFormat = header.u16();
  const sizes = Array.from({ length: 7 }, () => header.u32());
  const streams: Reader[] = [];
  let at = header.at;
  for (const size of sizes) {
    streams.push(new Reader(data.subarray(at, at + size)));
    at += size;
  }
  const [contours, points, flags, glyphStream, composites, boxes, instructions] = streams as [Reader, Reader, Reader, Reader, Reader, Reader, Reader];
  const overlap = options & 1 ? data.subarray(at, at + Math.ceil(glyphs / 8)) : undefined;
  const boxBits = boxes.bytes(4 * Math.floor((glyphs + 31) / 32));
  const hasBox = (i: number) => ((boxBits[i >> 3] as number) & (0x80 >> (i & 7))) !== 0;
  const parts: Buffer[] = [];
  const offsets: number[] = [0];
  const xMins: number[] = [];
  let length = 0;
  for (let i = 0; i < glyphs; i++) {
    const n = contours.i16();
    let glyph: Buffer = Buffer.alloc(0);
    if (n > 0) {
      const ends: number[] = [];
      let total = 0;
      for (let c = 0; c < n; c++) {
        total += points.u255();
        ends.push(total - 1);
      }
      const xs: number[] = [];
      const ys: number[] = [];
      const on: boolean[] = [];
      let x = 0;
      let y = 0;
      for (let p = 0; p < total; p++) {
        const [dx, dy, onCurve] = triplet(flags.u8(), glyphStream);
        x += dx;
        y += dy;
        xs.push(x);
        ys.push(y);
        on.push(onCurve);
      }
      const code = instructions.bytes(glyphStream.u255());
      const box = hasBox(i) ? [boxes.i16(), boxes.i16(), boxes.i16(), boxes.i16()] : [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      glyph = simpleGlyph(n, box, ends, code, xs, ys, on, overlap ? ((overlap[i >> 3] as number) & (0x80 >> (i & 7))) !== 0 : false);
      xMins.push(box[0] as number);
    } else if (n === -1) {
      if (!hasBox(i)) throw new Error(`WOFF2: composite glyph ${i} has no bounding box.`);
      const box = [boxes.i16(), boxes.i16(), boxes.i16(), boxes.i16()];
      const start = composites.at;
      let more = true;
      let hinted = false;
      while (more) {
        const flag = composites.u16();
        composites.u16();
        composites.bytes(flag & 0x0001 ? 4 : 2);
        composites.bytes(flag & 0x0008 ? 2 : flag & 0x0040 ? 4 : flag & 0x0080 ? 8 : 0);
        more = (flag & 0x0020) !== 0;
        hinted ||= (flag & 0x0100) !== 0;
      }
      const parts2 = [glyphHeader(-1, box), composites.data.subarray(start, composites.at)];
      if (hinted) {
        const size = glyphStream.u255();
        const count = Buffer.alloc(2);
        count.writeUInt16BE(size);
        parts2.push(count, instructions.bytes(size));
      }
      glyph = Buffer.concat(parts2);
      xMins.push(box[0] as number);
    } else if (n === 0) {
      xMins.push(0);
    } else throw new Error(`WOFF2: glyph ${i} has ${n} contours.`);
    const padded = indexFormat ? pad4(glyph.length) : (glyph.length + 1) & ~1;
    parts.push(glyph, Buffer.alloc(padded - glyph.length));
    length += padded;
    offsets.push(length);
  }
  const loca = Buffer.alloc(offsets.length * (indexFormat ? 4 : 2));
  offsets.forEach((offset, i) => (indexFormat ? loca.writeUInt32BE(offset, i * 4) : loca.writeUInt16BE(offset / 2, i * 2)));
  return { glyf: Buffer.concat(parts), loca, xMins };
}

/** One point's step from WOFF2's flag and triplet encoding: [dx, dy, on curve]. */
function triplet(flag: number, stream: Reader): [number, number, boolean] {
  const onCurve = !(flag >> 7);
  const f = flag & 0x7f;
  const sign = (bits: number, value: number) => (bits & 1 ? value : -value);
  if (f < 10) return [0, sign(f, ((f & 14) << 7) + stream.u8()), onCurve];
  if (f < 20) return [sign(f, (((f - 10) & 14) << 7) + stream.u8()), 0, onCurve];
  if (f < 84) {
    const b0 = f - 20;
    const b1 = stream.u8();
    return [sign(f, 1 + (b0 & 0x30) + (b1 >> 4)), sign(f >> 1, 1 + ((b0 & 0x0c) << 2) + (b1 & 0x0f)), onCurve];
  }
  if (f < 120) {
    const b0 = f - 84;
    const b1 = stream.u8();
    const b2 = stream.u8();
    return [sign(f, 1 + (Math.floor(b0 / 12) << 8) + b1), sign(f >> 1, 1 + (((b0 % 12) >> 2) << 8) + b2), onCurve];
  }
  if (f < 124) {
    const b1 = stream.u8();
    const b2 = stream.u8();
    const b3 = stream.u8();
    return [sign(f, (b1 << 4) + (b2 >> 4)), sign(f >> 1, ((b2 & 0x0f) << 8) + b3), onCurve];
  }
  const b1 = stream.u8();
  const b2 = stream.u8();
  const b3 = stream.u8();
  const b4 = stream.u8();
  return [sign(f, (b1 << 8) + b2), sign(f >> 1, (b3 << 8) + b4), onCurve];
}

function glyphHeader(contours: number, box: readonly number[]): Buffer {
  const out = Buffer.alloc(10);
  out.writeInt16BE(contours, 0);
  box.forEach((value, i) => out.writeInt16BE(value, 2 + i * 2));
  return out;
}

/** A simple TrueType glyph, its points written as flags with repeats, then x and y steps. */
function simpleGlyph(contours: number, box: readonly number[], ends: readonly number[], code: Buffer, xs: readonly number[], ys: readonly number[], on: readonly boolean[], overlap: boolean): Buffer {
  const head = Buffer.alloc(contours * 2 + 2);
  ends.forEach((end, i) => head.writeUInt16BE(end, i * 2));
  head.writeUInt16BE(code.length, contours * 2);
  const flagBytes: number[] = [];
  const xBytes: number[] = [];
  const yBytes: number[] = [];
  const step = (delta: number, out: number[], short: number, same: number) => {
    if (delta === 0) return same;
    if (delta > -256 && delta < 256) {
      out.push(Math.abs(delta));
      return short | (delta > 0 ? same : 0);
    }
    out.push((delta >> 8) & 0xff, delta & 0xff);
    return 0;
  };
  let last = -1;
  let repeats = 0;
  let px = 0;
  let py = 0;
  for (let i = 0; i < xs.length; i++) {
    let flag = (on[i] ? 0x01 : 0) | (overlap && i === 0 ? 0x40 : 0);
    flag |= step((xs[i] as number) - px, xBytes, 0x02, 0x10);
    flag |= step((ys[i] as number) - py, yBytes, 0x04, 0x20);
    px = xs[i] as number;
    py = ys[i] as number;
    if (flag === last && repeats < 255) {
      if (repeats === 0) flagBytes[flagBytes.length - 1] = (flagBytes[flagBytes.length - 1] as number) | 0x08;
      repeats++;
      continue;
    }
    if (repeats) flagBytes.push(repeats);
    flagBytes.push(flag);
    repeats = 0;
    last = flag;
  }
  if (repeats) flagBytes.push(repeats);
  return Buffer.concat([glyphHeader(contours, box), head, code, Buffer.from(flagBytes), Buffer.from(xBytes), Buffer.from(yBytes)]);
}

/** hmtx from WOFF2's transformed form, which leaves out side bearings that equal each glyph's xMin. */
function rebuildHmtx(data: Buffer, hhea: Buffer, maxp: Buffer, xMins: readonly number[] | undefined): Buffer {
  if (!xMins) throw new Error('WOFF2: a transformed hmtx needs a transformed glyf.');
  const metrics = hhea.readUInt16BE(34);
  const glyphs = maxp.readUInt16BE(4);
  const read = new Reader(data);
  const flags = read.u8();
  const advances = Array.from({ length: metrics }, () => read.u16());
  const lsbs = Array.from({ length: metrics }, (_, i) => (flags & 1 ? (xMins[i] as number) : read.i16()));
  const rest = Array.from({ length: glyphs - metrics }, (_, i) => (flags & 2 ? (xMins[metrics + i] as number) : read.i16()));
  const out = Buffer.alloc(metrics * 4 + rest.length * 2);
  advances.forEach((advance, i) => {
    out.writeUInt16BE(advance, i * 4);
    out.writeInt16BE(lsbs[i] as number, i * 4 + 2);
  });
  rest.forEach((lsb, i) => out.writeInt16BE(lsb, metrics * 4 + i * 2));
  return out;
}

/** A TrueType table checksum: the sum of its 32-bit words, zero padded. */
function checksum(data: Buffer): number {
  const padded = Buffer.concat([data, Buffer.alloc(pad4(data.length) - data.length)]);
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) sum = (sum + padded.readUInt32BE(i)) >>> 0;
  return sum;
}

// Finds the key of a recorded track, so the headline's plucks can play in it. Needs
// ffmpeg on PATH. Run with Node 22+.
//
//   node tools/music-key.ts <audio file> …
//
// It sums the track's pitch classes over its whole length (a chromagram, from short
// Fourier transforms of a mono copy at 11 kHz) and compares them with the
// Krumhansl–Kessler profiles of all 24 major and minor keys. A relative pair, like
// D major and B minor, shares its notes, so mixing those up costs the plucks nothing:
// they play the key's pentatonic, which is the same five notes for both.
import { execFileSync } from 'node:child_process';

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const;
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const RATE = 11025;
const SIZE = 4096;
const HOP = 2048;

export type Key = {
  /** "D major". */
  name: string;
  /** Its tonic's pitch class, 0 for C. */
  tonic: number;
  mode: 'major' | 'minor';
  /** How well the track matches the key's profile, −1 to 1. */
  fit: number;
  /** The next best key and how far behind it is, to show how sure the guess is. */
  runnerUp: string;
  margin: number;
  /** The key's pentatonic as MIDI notes in the octave under middle C, for plucks. */
  scale: number[];
  /** Each pitch class's share of the track, C to B, the strongest as 1. */
  chroma: number[];
};

export function findKey(path: string): Key {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 256 * 1024 * 1024 });
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 4));
  const chroma = chromagram(samples);
  const keys = Array.from({ length: 24 }, (_, i) => {
    const mode = i < 12 ? 'major' : 'minor';
    const tonic = i % 12;
    const profile = (mode === 'major' ? MAJOR : MINOR).map((_, pc) => (mode === 'major' ? MAJOR : MINOR)[(pc - tonic + 12) % 12] ?? 0);
    return { tonic, mode, fit: correlation(chroma, profile) } as const;
  }).sort((a, b) => b.fit - a.fit);
  const [best, next] = keys;
  if (!best || !next) throw new Error('No key found');
  const name = (k: { tonic: number; mode: string }) => `${NAMES[k.tonic]} ${k.mode}`;
  // A minor key's pentatonic is its relative major's.
  const major = best.mode === 'major' ? best.tonic : (best.tonic + 3) % 12;
  const scale = [0, 2, 4, 7, 9].map(step => 48 + ((major + step) % 12)).sort((a, b) => a - b);
  const top = Math.max(...chroma);
  return { name: name(best), tonic: best.tonic, mode: best.mode, fit: round(best.fit), runnerUp: name(next), margin: round(best.fit - next.fit), scale, chroma: chroma.map(c => round(c / top)) };
}

/** The energy in each pitch class, C to B, summed over the track. */
function chromagram(samples: Float32Array) {
  const chroma = new Array<number>(12).fill(0);
  const window = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (SIZE - 1)));
  // Each bin's pitch class, from about C2 to C7.
  const classes = Int8Array.from({ length: SIZE / 2 }, (_, k) => {
    const f = (k * RATE) / SIZE;
    if (f < 65 || f > 2100) return -1;
    return ((Math.round(69 + 12 * Math.log2(f / 440)) % 12) + 12) % 12;
  });
  const re = new Float64Array(SIZE), im = new Float64Array(SIZE), mag = new Float64Array(SIZE / 2);
  for (let start = 0; start + SIZE <= samples.length; start += HOP) {
    for (let i = 0; i < SIZE; i++) {
      re[i] = (samples[start + i] ?? 0) * (window[i] ?? 0);
      im[i] = 0;
    }
    fft(re, im);
    let loudest = 0;
    for (let k = 1; k < SIZE / 2; k++) {
      mag[k] = Math.hypot(re[k] ?? 0, im[k] ?? 0);
      loudest = Math.max(loudest, mag[k] ?? 0);
    }
    // Only clear peaks count: notes stand above their neighbours, while drums,
    // hiss and crackle spread evenly and would flatten every key into every other.
    for (let k = 2; k < SIZE / 2 - 1; k++) {
      const m = mag[k] ?? 0, pc = classes[k] ?? -1;
      if (pc < 0 || m < loudest * 0.05 || m <= (mag[k - 1] ?? 0) || m < (mag[k + 1] ?? 0)) continue;
      // Square-rooted, so a loud bass note doesn't drown out the chords.
      chroma[pc] = (chroma[pc] ?? 0) + Math.sqrt(m);
    }
  }
  return chroma;
}

/** An in-place radix-2 FFT. music-analyze.ts uses it too. */
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j] ?? 0, re[i] ?? 0];
      [im[i], im[j]] = [im[j] ?? 0, im[i] ?? 0];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len, wr = Math.cos(angle), wi = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = (re[b] ?? 0) * cr - (im[b] ?? 0) * ci, xi = (re[b] ?? 0) * ci + (im[b] ?? 0) * cr;
        re[b] = (re[a] ?? 0) - xr;
        im[b] = (im[a] ?? 0) - xi;
        re[a] = (re[a] ?? 0) + xr;
        im[a] = (im[a] ?? 0) + xi;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
}

function correlation(a: number[], b: number[]) {
  const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma = mean(a), mb = mean(b);
  let num = 0, da = 0, db = 0;
  a.forEach((x, i) => {
    const y = b[i] ?? 0;
    num += (x - ma) * (y - mb);
    da += (x - ma) ** 2;
    db += (y - mb) ** 2;
  });
  return num / Math.sqrt(da * db || 1);
}

const round = (x: number) => Math.round(x * 1000) / 1000;

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('Usage: node tools/music-key.ts <audio file> …');
    process.exit(1);
  }
  for (const file of files) {
    const key = findKey(file);
    console.log(`${file}\n  ${key.name} (fit ${key.fit}, next ${key.runnerUp} by ${key.margin})`);
    console.log(`  ${NAMES.map((n, i) => `${n} ${(key.chroma[i] ?? 0).toFixed(2)}`).join('  ')}`);
  }
}

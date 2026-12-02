// Measures the music takes the way a DJ sizes up a record before mixing it, so the
// player's sets can be curated without guesswork. Needs ffmpeg on PATH. Node 22+.
//
//   node tools/music-analyze.ts             every take in .music/candidates
//   node tools/music-analyze.ts house       one channel
//
// For each take it writes `features` into the take's .json and prints a table:
//
//   bpm      the tempo, from how the onsets repeat (half time reads as either half)
//   pulse    how clear the beat is, 0–1: near 0 for beatless ambient, high for house
//   bright   the spectrum's centre of mass in Hz: warm and dark low, airy high
//   sub      the share of the power under 90 Hz, in dB: the sub bass and the kick's
//            weight. Closer to 0 is heavier
//   low      the share from 90 to 250 Hz, in dB: the bass line's body
//   lra      loudness range in LU (ffmpeg's EBU R128): how much the level moves
//   steady   the body's level spread in dB, a second at a time: lower is steadier
//   drop     the biggest fall in level within two seconds of the body, in dB
//   build    the biggest rise within eight seconds, in dB
//   in/out   the first and last three seconds against the body, in dB: soft ends
//            crossfade well
//   gaps     seconds of the body that fall 20 dB under it, as in a breakdown
//   peak     true peak in dBFS
//   cue      where a DJ would mix in and out, in seconds: past a near-silent start
//            and before a long fade, where the music is within 12 dB of the body
//   key      with its Camelot code, which shows the keys that mix (same number, or
//            one step round the wheel)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fft, findKey, type Key } from './music-key.ts';

const RATE = 11025;
const SIZE = 1024;
const HOP = 512;

export type Features = {
  bpm: number;
  pulse: number;
  bright: number;
  sub: number;
  low: number;
  lra: number | null;
  steady: number;
  drop: number;
  build: number;
  intro: number;
  outro: number;
  gaps: number;
  peak: number | null;
  /** Seconds: where the music is first and last within 12 dB of the body. */
  cueIn: number;
  cueOut: number;
  camelot: string;
};

/** The Camelot wheel code for a key: D major is 10B, B minor its relative, 10A. */
export function camelot(key: Pick<Key, 'tonic' | 'mode'>) {
  const major = key.mode === 'major' ? key.tonic : (key.tonic + 3) % 12;
  return `${(((major * 7) % 12) + 7) % 12 + 1}${key.mode === 'major' ? 'B' : 'A'}`;
}

/** How far apart two keys sit on the wheel: 0 the same or relative, 1 a neighbour, more clashes. */
export function wheelDistance(a: string, b: string) {
  const na = Number.parseInt(a, 10), nb = Number.parseInt(b, 10);
  const around = Math.min(Math.abs(na - nb), 12 - Math.abs(na - nb));
  return around + (a.endsWith(b.slice(-1)) || around === 0 ? 0 : 1);
}

export function analyze(path: string, key: Key): Features {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 256 * 1024 * 1024 });
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 4));
  const seconds = samples.length / RATE;

  // Short frames: brightness and the onsets the tempo comes from.
  const window = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (SIZE - 1)));
  const re = new Float64Array(SIZE), im = new Float64Array(SIZE);
  let previous = new Float64Array(SIZE / 2);
  const flux: number[] = [];
  let centroidSum = 0, weightSum = 0, subPower = 0, lowPower = 0, allPower = 0;
  for (let start = 0; start + SIZE <= samples.length; start += HOP) {
    for (let i = 0; i < SIZE; i++) {
      re[i] = (samples[start + i] ?? 0) * (window[i] ?? 0);
      im[i] = 0;
    }
    fft(re, im);
    const mag = new Float64Array(SIZE / 2);
    let onset = 0, energy = 0, moment = 0;
    for (let k = 1; k < SIZE / 2; k++) {
      const m = Math.hypot(re[k] ?? 0, im[k] ?? 0), hz = (k * RATE) / SIZE;
      mag[k] = m;
      energy += m;
      allPower += m * m;
      if (hz < 90) subPower += m * m;
      else if (hz < 250) lowPower += m * m;
      moment += m * ((k * RATE) / SIZE);
      onset += Math.max(0, Math.log1p(m) - Math.log1p(previous[k] ?? 0));
    }
    previous = mag;
    flux.push(onset);
    centroidSum += moment;
    weightSum += energy;
  }

  // The tempo: the lag at which the onset curve best matches itself, 60 to 180 BPM.
  const mean = flux.reduce((s, x) => s + x, 0) / Math.max(1, flux.length);
  const env = flux.map(x => x - mean);
  const zero = env.reduce((s, x) => s + x * x, 0) || 1;
  const fps = RATE / HOP;
  let bestLag = 0, best = -Infinity;
  for (let lag = Math.round((fps * 60) / 180); lag <= Math.round((fps * 60) / 60); lag++) {
    let sum = 0;
    for (let i = lag; i < env.length; i++) sum += (env[i] ?? 0) * (env[i - lag] ?? 0);
    if (sum > best) { best = sum; bestLag = lag; }
  }

  // Levels a second at a time, in dB, then the body without its first and last stretch.
  const second = Array.from({ length: Math.floor(seconds) }, (_, s) => {
    let sum = 0;
    for (let i = s * RATE; i < (s + 1) * RATE; i++) sum += (samples[i] ?? 0) ** 2;
    return 10 * Math.log10(sum / RATE + 1e-12);
  });
  const edge = seconds > 60 ? 10 : 4;
  const smooth = second.map((_, i) => average(second.slice(Math.max(0, i - 1), i + 2)));
  const body = smooth.slice(edge, Math.max(edge + 1, smooth.length - edge));
  const middle = median(body);
  let drop = 0, build = 0;
  for (let i = edge; i < smooth.length - edge; i++) {
    drop = Math.max(drop, (smooth[i - 2] ?? -Infinity) - (smooth[i] ?? 0));
    build = Math.max(build, (smooth[i] ?? 0) - (smooth[i - 8] ?? Infinity));
  }

  // Cue points: the first and last seconds within 12 dB of the body, a second outside them.
  const audible = (db: number) => db >= middle - 12;
  const first = second.findIndex(audible);
  const last = second.length - 1 - [...second].reverse().findIndex(audible);
  const cueIn = Math.max(0, first - 1);
  const cueOut = Math.min(seconds, last + 2);

  const report = spawnSync('ffmpeg', ['-nostats', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const number = (pattern: RegExp) => { const v = Number(pattern.exec(report)?.[1]); return Number.isFinite(v) ? v : null; };

  return {
    bpm: round((60 * fps) / bestLag, 1),
    pulse: round(best / zero, 3),
    bright: Math.round(centroidSum / (weightSum || 1)),
    sub: round(10 * Math.log10(subPower / (allPower || 1) + 1e-9), 1),
    low: round(10 * Math.log10(lowPower / (allPower || 1) + 1e-9), 1),
    lra: number(/LRA:\s+(-?[\d.]+) LU\n/),
    steady: round(spread(body), 1),
    drop: round(drop, 1),
    build: round(build, 1),
    intro: round(average(second.slice(0, 3)) - middle, 1),
    outro: round(average(second.slice(-3)) - middle, 1),
    gaps: body.filter(db => db < middle - 20).length,
    peak: number(/Peak:\s+(-?[\d.]+) dBFS/),
    cueIn,
    cueOut: round(cueOut, 1),
    camelot: camelot(key),
  };
}

const average = (v: number[]) => v.reduce((s, x) => s + x, 0) / Math.max(1, v.length);
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };
const spread = (v: number[]) => { const m = average(v); return Math.sqrt(average(v.map(x => (x - m) ** 2))); };
const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = join(dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim()), '.music', 'candidates');
  const only = process.argv[2];
  const channels = readdirSync(root).filter(c => (!only || c === only) && existsSync(join(root, c)));
  const rows: string[][] = [['take', 'len', 'bpm', 'pulse', 'bright', 'sub', 'low', 'lra', 'steady', 'drop', 'build', 'in', 'out', 'gaps', 'peak', 'cue', 'key']];
  for (const channel of channels) {
    for (const name of readdirSync(join(root, channel)).filter(n => n.endsWith('.json')).sort()) {
      const path = join(root, channel, name);
      const take = JSON.parse(readFileSync(path, 'utf8')) as { file: string; duration: number; key?: Key };
      const key = take.key ?? findKey(join(root, channel, take.file));
      const features = analyze(join(root, channel, take.file), key);
      writeFileSync(path, `${JSON.stringify({ ...take, key, features }, null, 2)}\n`);
      const f = features;
      rows.push([take.file.replace(/\.mp3$/, ''), String(Math.round(take.duration)), String(f.bpm), String(f.pulse), String(f.bright), String(f.sub), String(f.low), String(f.lra ?? '?'), String(f.steady), String(f.drop), String(f.build), String(f.intro), String(f.outro), String(f.gaps), String(f.peak ?? '?'), `${f.cueIn}–${f.cueOut}`, `${key.name} ${f.camelot}${key.margin < 0.05 ? '?' : ''}`]);
    }
  }
  const widths = rows[0]?.map((_, i) => Math.max(...rows.map(r => (r[i] ?? '').length))) ?? [];
  for (const row of rows) console.log(row.map((cell, i) => cell.padEnd(widths[i] ?? 0)).join('  '));
}

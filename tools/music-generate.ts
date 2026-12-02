// Makes takes of the site's music with ElevenLabs Music, for Patrick to keep or cut
// by ear in the studio (?view=music). Needs ffmpeg on PATH. Run with Node 22+.
//
//   node tools/music-generate.ts                      what one take of every idea would cost
//   node tools/music-generate.ts --takes 2 --go       make two takes of every idea
//   node tools/music-generate.ts --channel lofi --go  one channel
//   node tools/music-generate.ts --idea lofi-rhodes,ambient-pads --go
//   node tools/music-generate.ts --channel house --sketch --takes 3 --go
//   node tools/music-generate.ts --from house-melodic-sketch-02.mp3 --go
//   node tools/music-generate.ts --refresh            re-measure the takes already made
//
// Nothing is spent without --go. The ideas and the shared brief are in
// tools/music-prompts.ts. --sketch makes 30-second takes, cheap and quick to judge,
// named <idea>-sketch-<nn>; the ideas Patrick keeps get full takes. --from grows a
// full take out of chosen sketches: a three-part plan (a soft start, the steady
// middle, a gentle end), each part conditioned on the sketch's own audio, so the full
// track keeps the sound that won.
//
// Takes go to .music/candidates/<channel>/<idea>-<nn>.mp3 in the main checkout, so
// every worktree shares them and removing a worktree never loses paid-for audio.
// Each has a .json beside it: the prompt, the model, and what the studio needs to
// compare takes fairly and pluck over them: the length, the loudness (LUFS), a
// waveform and the key.
//
// The API key comes from ELEVENLABS_API_KEY or, failing that, the macOS Keychain
// item "elevenlabs-api-key", added once with:
//   security add-generic-password -a "$USER" -s elevenlabs-api-key -w
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { findKey, type Key } from './music-key.ts';
import { briefFor, CHANNELS, IDEAS, type Channel, type Idea } from './music-prompts.ts';

const MODEL = 'music_v2_5';
const API = 'https://api.elevenlabs.io/v1/music';
/** The Music API's list price, for the estimate. A plan's included minutes go first. */
const DOLLARS_PER_MINUTE = 0.15;
/** Takes made at once. */
const PARALLEL = 2;
const PEAKS = 240;
/** A sketch's length in seconds. */
const SKETCH = 30;

export type Take = {
  idea: string;
  channel: Channel;
  take: number;
  file: string;
  prompt: string;
  seconds: number;
  /** A 30-second sketch rather than a full take. */
  sketch?: boolean;
  /** The sketch a full take was grown from. */
  from?: string;
  model: string;
  createdAt: string;
  songId: string | null;
  /** Measured from the file. */
  duration: number;
  lufs: number | null;
  /** 0–1, PEAKS of them, for the studio's waveform. */
  peaks: number[];
  /** Its key, for the plucks (tools/music-key.ts). */
  key: Key;
};

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const option = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const root = join(dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim()), '.music', 'candidates');
/** Files claimed for takes still being made; a failed run removes the ones left empty. */
const claimed = new Set<string>();

if (flag('refresh')) {
  refresh();
} else {
  await generate();
}

async function generate() {
  const channel = option('channel');
  if (channel && !CHANNELS.includes(channel as Channel)) fail(`Unknown channel "${channel}". Channels: ${CHANNELS.join(', ')}`);
  const ids = option('idea')?.split(',');
  const unknown = ids?.filter(id => !IDEAS.some(idea => idea.id === id));
  if (unknown?.length) fail(`Unknown idea ${unknown.join(', ')}. Ideas are in tools/music-prompts.ts`);
  const takes = Number(option('takes') ?? 1);
  if (!Number.isInteger(takes) || takes < 1 || takes > 6) fail('--takes is a whole number from 1 to 6');

  const sketch = flag('sketch');
  const sources = option('from')?.split(',').map(sketchNamed);
  const ideas = sources ? sources.map(source => source.idea) : IDEAS.filter(idea => (!channel || idea.channel === channel) && (!ids || ids.includes(idea.id)));
  const jobs: Job[] = (sources ?? ideas.map(idea => ({ idea, from: undefined }))).flatMap(job => Array.from({ length: takes }, () => job));
  const length = (idea: Idea) => (sketch ? SKETCH : idea.seconds);
  const minutes = jobs.reduce((sum, job) => sum + length(job.idea), 0) / 60;
  const kind = sketch ? 'sketch' : 'take';
  console.log(`${jobs.length} ${kind}${jobs.length === 1 ? '' : kind === 'sketch' ? 'es' : 's'}, ${minutes.toFixed(1)} minutes of music, about $${(minutes * DOLLARS_PER_MINUTE).toFixed(2)} at the API's list price.`);
  for (const job of sources ?? ideas.map(idea => ({ idea, from: undefined }))) console.log(`  ${job.idea.id}${job.from ? ` from ${job.from.file}` : ''} × ${takes}, ${length(job.idea)} s`);
  if (!flag('go')) {
    console.log('\nNothing made. Add --go to make them.');
    return;
  }

  const key = apiKey();
  const queue = [...jobs];
  let made = 0;
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const take = await make(job, key, sketch);
      made += 1;
      console.log(`[${made}/${jobs.length}] ${take.file}  ${fmt(take.duration)}  ${take.lufs?.toFixed(1) ?? '?'} LUFS  ${take.key.name}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, jobs.length) }, worker));
  console.log(`\nDone. Open the studio at ?view=music to listen.`);
}

type Job = { idea: Idea; from: Take | undefined };

/** A sketch already made, by its file name, with the idea it came from. */
function sketchNamed(file: string): { idea: Idea; from: Take } {
  const id = file.replace(/-sketch-\d+\.mp3$/, '');
  const idea = IDEAS.find(i => i.id === id);
  if (!idea || id === file) fail(`${file} isn't a sketch of an idea in tools/music-prompts.ts`);
  const path = join(root, idea.channel, file.replace(/\.mp3$/, '.json'));
  if (!existsSync(path)) fail(`No sketch ${file} in ${join(root, idea.channel)}`);
  const from = JSON.parse(readFileSync(path, 'utf8')) as Take;
  if (!from.songId) fail(`${file} has no song id to grow a take from`);
  return { idea, from };
}

/**
 * A full take's plan, grown from a sketch: a soft start, the steady middle and a
 * gentle end, each part described by the idea and conditioned on the sketch's body
 * (past its own fade-in when it has one), so the take keeps the sketch's sound.
 */
function planFrom(idea: Idea, from: Take) {
  const total = idea.seconds * 1000;
  const intro = Math.round(total * 0.25), outro = Math.round(total * 0.25);
  const styles = [...idea.prompt.split(/(?<=\.)\s+/).map(s => s.replace(/\.$/, '')), 'instrumental', 'background music for focused work'];
  const negative = ['vocals', 'singing', 'spoken word', 'drop', 'breakdown', 'solo'];
  const quietStart = ((from as Take & { features?: { intro: number } }).features?.intro ?? 0) < -10;
  const conditioning_ref = { song_id: from.songId, range: { start_ms: quietStart ? 10000 : 2000, end_ms: Math.min(28000, Math.round(from.duration * 1000) - 1500) } };
  const middle = idea.channel === 'house' ? 'a steady groove that builds slowly' : 'steady, with no build-ups';
  const part = (name: string, direction: string, duration_ms: number) => ({
    text: `[${name}]\n{instrumental, ${direction}}`,
    duration_ms,
    positive_styles: styles,
    negative_styles: negative,
    conditioning_ref,
    condition_strength: 'high',
  });
  return [part('Intro', 'eases in softly', intro), part('Main', middle, total - intro - outro), part('Outro', 'winds down gently', outro)];
}

async function make({ idea, from }: Job, key: string, sketch: boolean): Promise<Take> {
  const dir = join(root, idea.channel);
  mkdirSync(dir, { recursive: true });
  // Claim the next free number before the request, so parallel takes of one idea never collide.
  const stem = sketch ? `${idea.id}-sketch` : idea.id;
  const take = nextTake(dir, stem);
  const file = `${stem}-${String(take).padStart(2, '0')}.mp3`;
  const seconds = sketch ? SKETCH : idea.seconds;
  writeFileSync(join(dir, file), '');
  claimed.add(join(dir, file));
  const prompt = `${idea.prompt} ${briefFor(idea.channel)}`;
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify(from
      ? { composition_plan: { chunks: planFrom(idea, from) }, model_id: MODEL }
      : { prompt, music_length_ms: seconds * 1000, model_id: MODEL, force_instrumental: true }),
    signal: AbortSignal.timeout(10 * 60 * 1000),
  });
  if (!res.ok) {
    execFileSync('rm', ['-f', join(dir, file)]);
    fail(`ElevenLabs said ${res.status} for ${idea.id}: ${await res.text()}`);
  }
  writeFileSync(join(dir, file), Buffer.from(await res.arrayBuffer()));
  claimed.delete(join(dir, file));
  const record: Take = {
    idea: idea.id,
    channel: idea.channel,
    take,
    file,
    prompt,
    seconds,
    ...(sketch ? { sketch: true } : {}),
    ...(from ? { from: from.file } : {}),
    model: MODEL,
    createdAt: new Date().toISOString(),
    songId: res.headers.get('song-id'),
    ...measure(join(dir, file)),
  };
  writeFileSync(join(dir, file.replace(/\.mp3$/, '.json')), `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

function nextTake(dir: string, id: string) {
  const taken = readdirSync(dir)
    .map(name => new RegExp(`^${id}-(\\d+)\\.mp3$`).exec(name)?.[1])
    .filter((n): n is string => n !== undefined)
    .map(Number);
  return Math.max(0, ...taken) + 1;
}

/** Length, loudness and a waveform, read from the file. */
function measure(path: string): Pick<Take, 'duration' | 'lufs' | 'peaks' | 'key'> {
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], { encoding: 'utf8' }).trim());
  // ffmpeg writes the loudness summary to stderr; its last I: is the whole file's.
  const report = spawnSync('ffmpeg', ['-nostats', '-hide_banner', '-i', path, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const lufs = Number([...report.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1] ?? NaN);
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-ar', '2000', '-f', 'f32le', '-'], { maxBuffer: 64 * 1024 * 1024 });
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 4));
  const size = Math.max(1, Math.floor(samples.length / PEAKS));
  const raw = Array.from({ length: PEAKS }, (_, i) => {
    let peak = 0;
    for (let j = i * size; j < Math.min(samples.length, (i + 1) * size); j++) peak = Math.max(peak, Math.abs(samples[j] ?? 0));
    return peak;
  });
  const top = Math.max(...raw, 1e-6);
  return { duration, lufs: Number.isFinite(lufs) ? lufs : null, peaks: raw.map(p => Math.round((p / top) * 1000) / 1000), key: findKey(path) };
}

/** Re-measures every take already made, keeping what the API said about it. */
function refresh() {
  let count = 0;
  for (const channel of CHANNELS) {
    const dir = join(root, channel);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter(n => n.endsWith('.json'))) {
      const path = join(dir, name);
      const take = JSON.parse(readFileSync(path, 'utf8')) as Take;
      writeFileSync(path, `${JSON.stringify({ ...take, ...measure(join(dir, take.file)) }, null, 2)}\n`);
      count += 1;
    }
  }
  console.log(`Re-measured ${count} take${count === 1 ? '' : 's'} in ${root}`);
}

function apiKey() {
  const fromEnv = process.env.ELEVENLABS_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  try {
    return execFileSync('security', ['find-generic-password', '-s', 'elevenlabs-api-key', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    fail('No ElevenLabs API key. Set ELEVENLABS_API_KEY, or add it to the Keychain once with:\n  security add-generic-password -a "$USER" -s elevenlabs-api-key -w');
  }
}

function fmt(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
}

function fail(message: string): never {
  for (const path of claimed) if (existsSync(path) && statSync(path).size === 0) rmSync(path);
  console.error(message);
  process.exit(1);
}

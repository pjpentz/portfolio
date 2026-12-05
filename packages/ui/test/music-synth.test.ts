import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FADE_OUT, RELEASE } from '../src/music/music-lifecycle.ts';
import { GENRES, Music, Synth, TRACKS, type Genre, type Session } from '../src/music/music.ts';
import { FakeAudioContext, FakeNode, isBufferSource, isOscillator, type FakeSource } from './fake-audio-context.ts';
import { FakeClock, seeded } from './fake-clock.ts';
import { apply, expectOn, newPage, nextStep, stepLabel, type Step } from './lab-steps.ts';

// The real music (music.ts, sound and lifecycle together) on a fake AudioContext and
// a fake clock. The graph shows what would be heard: a session is audible while its
// output is connected, and a voice while it hasn't stopped. Random sequences check
// that nothing outlives its fade and nothing sounds without a click; fixed ones
// check the fades' approved timing and the plucks.

const LEVEL = 0.5; // music.ts: the track's level while playing
const outOf = (s: Session) => s.out as unknown as FakeNode;
const connected = (s: Session) => outOf(s).outputs.size > 0;

/** The sound, watched: every session it opens, when each faded, and checks at release and rest. */
class ProbedSynth extends Synth {
  readonly sessions: Session[] = [];
  readonly fadedAt = new Map<Session, number>();
  private readonly rig: Rig;

  constructor(rig: Rig, ctx: FakeAudioContext) {
    super(ctx as unknown as AudioContext);
    this.rig = rig;
  }

  open(genre: Genre) {
    const s = super.open(genre);
    this.sessions.push(s);
    return s;
  }

  fade(s: Session) {
    this.fadedAt.set(s, this.now());
    super.fade(s);
  }

  release(s: Session) {
    // The fade has finished: cutting the voices now can't be heard.
    assert.ok(s.out.gain.value < 1e-4, this.rig.say(`a session was released ${(20 * Math.log10(s.out.gain.value)).toFixed(1)} dB loud`));
    super.release(s);
    assert.ok(!connected(s), this.rig.say('a released session is still connected'));
  }

  suspend() {
    assert.ok(this.sessions.every(s => !connected(s)), this.rig.say('the audio thread rested while a session was still connected'));
    super.suspend();
  }
}

class Rig {
  readonly clock = new FakeClock();
  readonly page = newPage();
  readonly music: Music;
  ctx: FakeAudioContext | null = null;
  synth: ProbedSynth | null = null;
  on = false;
  clicking = false;
  private readonly steps: string[] = [];
  private readonly label: string;

  constructor(label: string, latency: () => number = () => 0) {
    this.label = label;
    this.music = new Music(() => {
      const ctx = (this.ctx = new FakeAudioContext(this.clock, latency));
      ctx.onStart = () => assert.ok(this.clicking || this.music.on, this.say('a voice started while Music was off'));
      return (this.synth = new ProbedSynth(this, ctx));
    }, this.clock, 'lofi');
    this.clock.onFire = () => {
      this.ctx?.settle();
      this.check();
    };
  }

  say(problem: string) {
    return `${problem} (${this.label}, at ${this.clock.now.toFixed(3)} s, after: ${this.steps.slice(-12).join(', ')})`;
  }

  step(step: Step) {
    this.clock.advance(step.gap);
    this.ctx?.settle();
    this.steps.push(stepLabel(step));
    this.clicking = step.name === 'click' && !this.music.on;
    this.on = expectOn(step, this.on);
    try { apply(step, this.page, this.music); } finally { this.clicking = false; }
    this.check();
  }

  /** Sessions not yet faded, and those still connected. */
  get live() { return this.synth?.sessions.filter(s => !this.synth?.fadedAt.has(s)) ?? []; }

  check() {
    assert.equal(this.music.on, this.on, this.say('Music is not in the state the steps asked for'));
    const synth = this.synth, ctx = this.ctx;
    if (!synth || !ctx) return;
    const live = this.live;
    assert.ok(live.length <= (this.on ? 1 : 0), this.say('more sessions play than Music allows'));
    if (this.on) {
      assert.equal(live[0]?.genre, this.page.genre, this.say('the playing session is not the chosen genre'));
      assert.equal(ctx.state, 'running', this.say('Music is on and the audio thread rests'));
    }
    // Once a crossfade has had its time, only the playing session is connected.
    for (const s of synth.sessions) {
      const faded = synth.fadedAt.get(s);
      if (faded !== undefined && connected(s)) assert.ok(ctx.currentTime - faded <= RELEASE + 0.05, this.say('a faded session is still connected after its release'));
    }
  }

  /** Off, and long enough for every fade: nothing connected, no voice left, the audio thread resting. */
  finish() {
    this.steps.push('stop');
    this.music.stop();
    this.on = false;
    this.clock.advance(RELEASE + 3);
    const ctx = this.ctx, synth = this.synth;
    if (!ctx || !synth) return;
    ctx.settle();
    assert.ok(synth.sessions.every(s => !connected(s)), this.say('once off, a session is still connected'));
    // Every voice has stopped (the tape wobble's LFO, made with the synth, never sounds on its own).
    const voices = ctx.sources.slice(1);
    assert.ok(voices.every(v => v.ended), this.say(`once off, ${voices.filter(v => !v.ended).length} voices still sound`));
    assert.equal(ctx.state, 'suspended', this.say('once off, the audio thread never rested'));
    assert.equal(this.clock.pending, 0, this.say('once off, timers are still waiting'));
  }
}

const SEQUENCES = 400;
const STEPS = 30;

test(`${SEQUENCES} random sequences on the real music keep every invariant`, () => {
  let sessions = 0, voices = 0;
  for (let seed = 1; seed <= SEQUENCES; seed++) {
    const random = seeded(seed * 7919);
    const rig = new Rig(`seed ${seed * 7919}`, () => (random() < 0.5 ? 0 : random() * 0.3));
    for (let i = 0; i < STEPS; i++) rig.step(nextStep(random, rig.page));
    rig.finish();
    sessions += rig.synth?.sessions.length ?? 0;
    voices += rig.ctx?.sources.length ?? 0;
  }
  // The sequences play real music, not just quiet pages.
  assert.ok(sessions > SEQUENCES * 2, `only ${sessions} sessions played`);
  assert.ok(voices > SEQUENCES * 100, `only ${voices} voices played`);
});

/** Turns Cupcake and Music on in `genre` and lets it play for `seconds`. */
function playing(genre: Genre, seconds = 3) {
  const rig = new Rig(genre);
  rig.step({ name: 'genre', gap: 0, genre });
  rig.step({ name: 'cupcake on', gap: 0 });
  rig.step({ name: 'click', gap: 0 });
  rig.clock.advance(seconds);
  const s = rig.live[0];
  assert.ok(s && rig.synth && rig.ctx);
  return { rig, s, synth: rig.synth, ctx: rig.ctx };
}

const near = (actual: number, expected: number, what: string) => assert.ok(Math.abs(actual - expected) < 1e-3, `${what}: ${actual.toFixed(4)}, not ${expected.toFixed(4)}`);

/** The fade-in's floor, 24 dB down, and the level halfway through it, 12 dB down (music.ts). */
const FLOOR = 10 ** (-24 / 20);
const HALFWAY = 10 ** (-12 / 20);

test('the music rises from 24 dB down over 1 s, evenly in decibels, and fades out over 0.3 s with its tails following over the next 0.3 s', () => {
  const { rig, s, ctx } = playing('lofi', 0);
  const on = ctx.currentTime;
  near(s.bus.gain.value, LEVEL, 'the track at Music on');
  near(s.out.gain.value, FLOOR, 'the output at Music on');
  rig.clock.advance(0.5);
  near(s.out.gain.value, HALFWAY, 'the output 0.5 s after Music on');
  rig.clock.advance(0.5);
  near(s.out.gain.value, 1, 'the output 1 s after Music on');
  rig.clock.advance(3);
  rig.step({ name: 'click', gap: 0 });
  const off = ctx.currentTime;
  assert.ok(off > on);
  rig.clock.advance(FADE_OUT);
  assert.ok(s.bus.gain.value < LEVEL * 0.05 + 1e-3, 'the track is 26 dB down 0.3 s after Music off');
  near(s.out.gain.value, 1, 'the output 0.3 s after Music off');
  rig.clock.advance(FADE_OUT);
  near(s.out.gain.value, Math.exp(-3), 'the output 0.6 s after Music off');
  rig.clock.advance(RELEASE - 2 * FADE_OUT + 0.05);
  assert.equal(connected(s), false);
  rig.finish();
});

test('turning Music off during the fade-in holds the output where it got to, then fades it', () => {
  const { rig, s } = playing('lofi', 0);
  rig.clock.advance(0.25);
  const reached = s.out.gain.value;
  assert.ok(reached > FLOOR && reached < HALFWAY, 'a quarter of the way up');
  rig.step({ name: 'click', gap: 0 });
  rig.clock.advance(FADE_OUT / 2);
  near(s.out.gain.value, reached, 'the output while the track fades');
  rig.clock.advance(RELEASE);
  assert.equal(connected(s), false);
  rig.finish();
});

test('a genre change crossfades: the old track out over 0.3 s, the new one up from 24 dB down over 0.6 s, Music on throughout', () => {
  const { rig, s: old, ctx } = playing('lofi');
  rig.step({ name: 'genre', gap: 0, genre: 'chillwave' });
  const fresh = rig.live[0];
  assert.ok(fresh && fresh !== old);
  assert.equal(fresh.genre, 'chillwave');
  const at = ctx.currentTime;
  rig.clock.advance(FADE_OUT);
  assert.ok(old.bus.gain.value < LEVEL * 0.05 + 1e-3, 'the old track is 26 dB down after 0.3 s');
  near(fresh.out.gain.value, HALFWAY, 'the new output 0.3 s after the change');
  rig.clock.advance(FADE_OUT);
  near(fresh.out.gain.value, 1, 'the new output 0.6 s after the change');
  assert.equal(rig.music.on, true);
  rig.clock.advance(RELEASE);
  assert.equal(connected(old), false);
  assert.equal(connected(fresh), true);
  assert.ok(ctx.currentTime - at > RELEASE);
  rig.finish();
});

test('releasing a session stops every voice it scheduled, including bars not yet started', () => {
  const { rig, s, ctx } = playing('chillwave', 2.5);
  const mine = ctx.sources.filter(v => v.startAt !== null && v.startAt > ctx.currentTime);
  assert.ok(mine.length > 0, 'the lookahead has scheduled voices ahead of the clock');
  rig.step({ name: 'click', gap: 0 });
  rig.clock.advance(RELEASE + 0.05);
  ctx.settle();
  assert.equal(connected(s), false);
  assert.ok(mine.every(v => v.ended), 'every voice scheduled ahead was stopped');
  rig.finish();
});

/** Plucks a line and returns the voices it made. */
function pluck(rig: Rig, ctx: FakeAudioContext, line: number): FakeSource[] {
  const before = ctx.sources.length;
  rig.music.pluck(line, 0.8, 0.5);
  return ctx.sources.slice(before);
}

const midiOf = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
const chordTones = (genre: Genre, s: Session, time: number) => {
  const chords = TRACKS[genre].chords, bar = (60 / TRACKS[genre].bpm) * 4;
  const chord = chords[Math.floor(Math.max(0, time - s.start) / bar) % chords.length] ?? [];
  return [...chord, ...chord.map(m => m + 12), ...chord.map(m => m + 24)];
};

test("plucks use the playing genre's voice and a tone of the chord it's playing, also right after a genre change", () => {
  const voices: Record<Genre, (made: FakeSource[]) => boolean> = {
    lofi: made => made.length === 3 && made.every(v => isOscillator(v) && v.type === 'sine'), // electric piano: carrier, FM and tine
    chillwave: made => made.length === 1 && made.every(v => isOscillator(v) && v.type === 'sawtooth'), // synth pluck
    chillstep: made => made.length === 2 && made.every(v => isOscillator(v) && v.type === 'sine'), // bell: carrier and FM
    ambient: made => made.length === 1 && made.every(v => isBufferSource(v) && !v.loop), // plucked string
    noise: made => made.length === 1 && made.every(v => isBufferSource(v) && !v.loop),
    house: made => made.length === 1 && made.every(v => isOscillator(v) && v.type === 'sawtooth'), // synth pluck
  };
  for (const genre of GENRES) {
    const { rig, s, ctx } = playing(genre, 6);
    const made = pluck(rig, ctx, 1);
    assert.ok(voices[genre](made), `${genre} plucks in its own voice`);
    const first = made[0];
    if (first && isOscillator(first)) assert.ok(chordTones(genre, s, ctx.currentTime).includes(midiOf(first.frequency.value)), `${genre} plucks a chord tone`);
    // Straight after a change, the new genre's voice and chord.
    const next = GENRES[(GENRES.indexOf(genre) + 1) % GENRES.length] ?? 'lofi';
    rig.step({ name: 'genre', gap: 0, genre: next });
    const fresh = rig.live[0];
    assert.ok(fresh);
    const after = pluck(rig, ctx, 0);
    assert.ok(voices[next](after), `after ${genre}, ${next} plucks in its own voice`);
    const tone = after[0];
    if (tone && isOscillator(tone)) assert.ok(chordTones(next, fresh, ctx.currentTime).includes(midiOf(tone.frequency.value)), `after ${genre}, ${next} plucks its own chord`);
    rig.finish();
  }
});

/** Every node a node reaches, following its connections. */
function reach(from: FakeNode): FakeNode[] {
  const seen = new Set<FakeNode>(), todo = [from];
  while (todo.length) {
    const node = todo.pop();
    if (!node || seen.has(node)) continue;
    seen.add(node);
    node.outputs.forEach(out => { if (out instanceof FakeNode) todo.push(out); });
  }
  return [...seen];
}

test("the music keeps its level under plucks: the track doesn't dip, and plucks reach the speakers past its compressor", () => {
  const { rig, s, ctx } = playing('lofi', 3);
  const plucks = s.plucks as unknown as FakeNode;
  const compressors = (from: FakeNode) => reach(from).filter((n): n is FakeNode & { threshold: { value: number } } => n.kind === 'compressor');
  assert.deepEqual(compressors(plucks).map(c => c.threshold.value), [-1], 'plucks pass only the limiter');
  assert.deepEqual(compressors(outOf(s)).map(c => c.threshold.value).sort((a, b) => a - b), [-18, -1], 'the music passes its compressor, then the limiter');
  for (let line = 0; line < 3; line++) {
    pluck(rig, ctx, line);
    rig.clock.advance(0.09);
    near(s.bus.gain.value, LEVEL, `the track after line ${line} sounds`);
  }
  rig.clock.advance(1);
  near(s.bus.gain.value, LEVEL, 'the track a second after the sweep');
  near(s.out.gain.value, 1, 'the output a second after the sweep');
  rig.finish();
});

test('plucks are silent while Music is off, and before it was ever on', () => {
  const rig = new Rig('silent plucks');
  rig.step({ name: 'cupcake on', gap: 0 });
  rig.music.pluck(0, 1, 0.5);
  assert.equal(rig.ctx, null);
  rig.step({ name: 'click', gap: 0 });
  rig.step({ name: 'click', gap: 1 });
  const ctx = rig.ctx;
  assert.ok(ctx);
  assert.deepEqual(pluck(rig, ctx, 0), []);
  rig.finish();
});

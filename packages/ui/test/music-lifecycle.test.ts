import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FADE_OUT, MusicLifecycle, RELEASE, type MusicAudio } from '../src/music/music-lifecycle.ts';
import type { Genre } from '../src/music/music.ts';
import { FakeClock, seeded } from './fake-clock.ts';
import { apply, expectOn, newPage, nextStep, stepLabel, type Step } from './lab-steps.ts';

// The music lifecycle against a fake sound and a fake clock, through every order of
// clicks, genre changes, hides, shows, unmounts, remounts and Cupcake ending that
// thousands of seeded random sequences find. The fake checks each call as it
// happens; the harness checks the whole state after every step and every timer.

type Session = { genre: Genre; fadedAt: number | null; releasedAt: number | null };

const playing = (s: Session) => s.fadedAt === null;
const fading = (s: Session) => s.fadedAt !== null && s.releasedAt === null;

/** A sound that only records, with an audio clock that starts a moment after each resume, like a real one. */
class FakeAudio implements MusicAudio<Genre, Session> {
  readonly sessions: Session[] = [];
  awake = false;
  private readonly h: Harness;
  private base = 0;
  private runningSince: number | null = null;

  constructor(h: Harness) { this.h = h; }

  now() { return this.base + (this.runningSince === null ? 0 : Math.max(0, this.h.clock.now - this.runningSince)); }

  resume() {
    assert.ok(this.h.clicking, this.h.say('the audio thread woke without a click on Music'));
    if (this.runningSince === null) this.runningSince = this.h.clock.now + this.h.latency();
    this.awake = true;
  }

  suspend() {
    assert.ok(this.sessions.every(s => s.releasedAt !== null), this.h.say('the audio thread rested while a session was playing or fading'));
    assert.ok(!this.h.on, this.h.say('the audio thread rested while Music was on'));
    assert.ok(this.awake, this.h.say('the audio thread rested twice'));
    this.base = this.now();
    this.runningSince = null;
    this.awake = false;
  }

  open(genre: Genre) {
    assert.ok(!this.h.clock.firing, this.h.say('a timer started a session'));
    assert.ok(this.h.on, this.h.say('a session started while Music was off'));
    assert.equal(genre, this.h.page.genre, this.h.say('a session started in a genre other than the chosen one'));
    assert.ok(!this.sessions.some(playing), this.h.say('a session started while another was playing'));
    const s: Session = { genre, fadedAt: null, releasedAt: null };
    this.sessions.push(s);
    return s;
  }

  schedule(s: Session) {
    assert.ok(playing(s), this.h.say('a faded session scheduled more bars'));
    assert.ok(this.awake, this.h.say('bars were scheduled while the audio thread rested'));
  }

  fade(s: Session) {
    assert.ok(!this.h.clock.firing, this.h.say('a timer faded a session'));
    assert.ok(playing(s), this.h.say('a session faded twice'));
    s.fadedAt = this.now();
  }

  release(s: Session) {
    assert.ok(fading(s), this.h.say('a session was released twice, or before it faded'));
    assert.ok(this.now() - (s.fadedAt ?? 0) >= RELEASE, this.h.say('a session was released before its fade finished on the audio clock'));
    s.releasedAt = this.now();
  }
}

class Harness {
  readonly clock = new FakeClock();
  readonly page = newPage();
  readonly music: MusicLifecycle<Genre, Session, FakeAudio>;
  readonly latency: () => number;
  audio: FakeAudio | null = null;
  /** Whether Music should be on, from the steps alone. */
  on = false;
  /** Inside a click that turns Music on. */
  clicking = false;
  /** What the last notification said. */
  heard = false;
  private readonly steps: string[] = [];
  private readonly label: string;

  constructor(label: string, latency: () => number = () => 0) {
    this.label = label;
    this.latency = latency;
    this.music = new MusicLifecycle<Genre, Session, FakeAudio>(() => (this.audio = new FakeAudio(this)), this.clock, 'lofi');
    this.music.subscribe(() => { this.heard = this.music.on; });
    this.clock.onFire = () => this.check();
  }

  /** A failure message that replays the sequence. */
  say(problem: string) {
    return `${problem} (${this.label}, at ${this.clock.now.toFixed(3)} s, after: ${this.steps.slice(-12).join(', ')})`;
  }

  step(step: Step) {
    this.clock.advance(step.gap);
    this.steps.push(stepLabel(step));
    this.clicking = step.name === 'click' && !this.music.on;
    this.on = expectOn(step, this.on);
    try { apply(step, this.page, this.music); } finally { this.clicking = false; }
    this.check();
    assert.equal(this.heard, this.music.on, this.say('the Music control was not told it changed'));
  }

  /** The whole state, after every step and every timer. */
  check() {
    assert.equal(this.music.on, this.on, this.say('Music is not in the state the steps asked for'));
    const audio = this.audio;
    if (!audio) {
      assert.ok(!this.on, this.say('Music is on with no sound made'));
      return;
    }
    const live = audio.sessions.filter(playing);
    assert.ok(live.length <= 1, this.say('two sessions are playing'));
    if (this.on) {
      assert.equal(live.length, 1, this.say('Music is on and nothing plays'));
      assert.equal(live[0]?.genre, this.page.genre, this.say('the playing session is not the chosen genre'));
      assert.ok(audio.awake, this.say('Music is on and the audio thread rests'));
    } else {
      assert.equal(live.length, 0, this.say('Music is off and a session still plays'));
    }
    // A crossfade completes: no session stays audible past its release.
    for (const s of audio.sessions.filter(fading)) {
      assert.ok(audio.now() - (s.fadedAt ?? 0) <= RELEASE + 0.05, this.say('a faded session was never released'));
    }
    if (!audio.awake) assert.ok(audio.sessions.every(s => s.releasedAt !== null), this.say('the audio thread rests with a session still sounding'));
  }

  /** Off, then long enough for every fade: everything released, the audio thread resting, no timers left. */
  finish() {
    this.steps.push('stop');
    this.music.stop();
    this.on = false;
    this.check();
    this.clock.advance(RELEASE + 3);
    const audio = this.audio;
    if (audio) {
      assert.ok(audio.sessions.every(s => s.releasedAt !== null), this.say('once off, a session was never released'));
      assert.ok(!audio.awake, this.say('once off, the audio thread never rested'));
    }
    assert.equal(this.clock.pending, 0, this.say('once off, timers are still waiting'));
  }
}

const SEQUENCES = 3000;
const STEPS = 40;

test(`${SEQUENCES} random sequences of ${STEPS} steps keep every invariant`, () => {
  let sessions = 0, crossfades = 0;
  for (let seed = 1; seed <= SEQUENCES; seed++) {
    const random = seeded(seed);
    // Half the runs wake the audio thread at once; the rest take up to 300 ms, as real devices can.
    const h = new Harness(`seed ${seed}`, () => (random() < 0.5 ? 0 : random() * 0.3));
    for (let i = 0; i < STEPS; i++) {
      const was = h.music.on, genre = h.page.genre, step = nextStep(random, h.page);
      h.step(step);
      if (was && h.music.on && step.name === 'genre' && step.genre !== genre) crossfades++;
    }
    h.finish();
    sessions += h.audio?.sessions.length ?? 0;
  }
  // The sequences reach the cases that matter, not just the quiet ones.
  assert.ok(sessions > SEQUENCES * 3, `only ${sessions} sessions played`);
  assert.ok(crossfades > SEQUENCES / 2, `only ${crossfades} crossfades`);
});

test('a late release never rests the audio thread while a newer session fades (review round 4)', () => {
  const h = new Harness('round 4');
  h.step({ name: 'cupcake on', gap: 0 });
  h.step({ name: 'click', gap: 0 });
  h.step({ name: 'genre', gap: 0.1, genre: 'noise' });
  h.step({ name: 'click', gap: 1.29 }); // off at 1.39 s, while the lo-fi session is releasing at 1.4 s
  h.clock.advance(0.05);
  assert.ok(h.audio?.awake, 'still awake while Noise fades');
  h.clock.advance(RELEASE);
  assert.ok(!h.audio?.awake, 'rests once Noise has faded');
  h.finish();
});

test('hiding the page fades the music out, and showing it again stays silent until a click', () => {
  const h = new Harness('hide');
  h.step({ name: 'cupcake on', gap: 0 });
  h.step({ name: 'click', gap: 0 });
  h.step({ name: 'hide', gap: 2 });
  assert.equal(h.music.on, false);
  h.step({ name: 'show', gap: 0.5 });
  h.clock.advance(5);
  assert.equal(h.music.on, false);
  assert.equal(h.audio?.sessions.filter(playing).length, 0);
  assert.equal(h.audio?.awake, false);
  h.step({ name: 'click', gap: 0 });
  assert.equal(h.audio?.sessions.filter(playing).length, 1);
  h.finish();
});

test('a genre change crossfades: the old session fades as the new one starts, and Music stays on', () => {
  const h = new Harness('crossfade');
  h.step({ name: 'cupcake on', gap: 0 });
  h.step({ name: 'click', gap: 0 });
  h.step({ name: 'genre', gap: 3, genre: 'chillstep' });
  const [old, fresh] = h.audio?.sessions ?? [];
  assert.equal(old?.genre, 'lofi');
  assert.equal(old?.fadedAt, h.audio?.now());
  assert.equal(fresh?.genre, 'chillstep');
  assert.equal(h.music.on, true);
  h.clock.advance(RELEASE + FADE_OUT);
  assert.notEqual(old?.releasedAt, null);
  assert.equal(fresh?.fadedAt, null);
  h.finish();
});

test('nothing is made or woken before the first click on Music', () => {
  const h = new Harness('no click');
  for (const step of [
    { name: 'genre', gap: 0.2, genre: 'ambient' },
    { name: 'cupcake on', gap: 0.1 },
    { name: 'hide', gap: 1 },
    { name: 'show', gap: 1 },
    { name: 'cupcake off', gap: 0.1 },
    { name: 'unmount', gap: 0.1 },
    { name: 'remount', gap: 0.1 },
  ] as const) h.step(step);
  assert.equal(h.audio, null);
  h.finish();
});

test('after a slow wake, a release waits for the audio clock, so the fade is never cut', () => {
  const h = new Harness('slow wake', () => 0.25);
  h.step({ name: 'cupcake on', gap: 0 });
  h.step({ name: 'click', gap: 0 });
  h.step({ name: 'click', gap: 0.1 }); // off while the audio clock hasn't started
  h.clock.advance(RELEASE + 0.01);
  assert.equal(h.audio?.sessions[0]?.releasedAt, null, 'the page clock passed the release, the audio clock had not');
  h.clock.advance(0.3);
  assert.notEqual(h.audio?.sessions[0]?.releasedAt, null);
  h.finish();
});

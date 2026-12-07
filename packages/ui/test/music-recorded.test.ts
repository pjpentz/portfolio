import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RELEASE } from '../src/music/music-lifecycle.ts';
import { Music, Synth, type Genre, type Library } from '../src/music/music.ts';
import { FakeAudioContext, type FakeParam } from './fake-audio-context.ts';
import { FakeClock, seeded } from './fake-clock.ts';
import { FakeMedia } from './fake-media.ts';

// Recorded tracks (music.ts) on fake audio elements: channel changes faster than the
// fades, play and pause over and over, and crossfades that wait for a slow start.
// What's heard is a deck that's playing with its gain up.

(globalThis as { Audio?: unknown }).Audio = FakeMedia;

const CHANNELS = ['lofi', 'ambient', 'chillstep', 'house'] as const satisfies readonly Genre[];
const LEVEL = 1 / 0.84; // music.ts: a track at the target loudness, under the limiter's ceiling

type Deck = { el: FakeMedia; gain: { gain: FakeParam }; session: { out: { gain: FakeParam } } | null };

function rig({ length = 60, delay = 0.1, fails = () => false }: { length?: number; delay?: number | ((src: string) => number); fails?: (src: string) => boolean } = {}) {
  const clock = new FakeClock();
  const library: Library = Object.fromEntries(CHANNELS.map(channel => [channel, ['a', 'b'].map(take => ({ id: `${channel}-${take}`, title: take, src: `/${channel}-${take}.m4a`, lufs: -17 }))]));
  FakeMedia.clock = clock;
  FakeMedia.delay = typeof delay === 'number' ? () => delay : delay;
  FakeMedia.fails = fails;
  FakeMedia.made = [];
  FakeMedia.lengths = Object.fromEntries(Object.values(library).flat().map(track => [track.src, length]));
  let synth: Synth | null = null;
  const music = new Music(() => (synth = new Synth(new FakeAudioContext(clock) as unknown as AudioContext)), clock, 'lofi');
  music.setLibrary(library);
  const decks = () => (synth as unknown as { decks: Deck[] } | null)?.decks ?? [];
  /** The decks being heard, by track. */
  const heard = () => decks().filter(deck => deck.el.playing && deck.gain.gain.value > 0.01);
  const gainOf = (pattern: RegExp) => decks().find(deck => pattern.test(deck.el.src))?.gain.gain.value ?? 0;
  /** The playing session's output level, where its fade-in has got to. */
  const output = () => decks().find(deck => deck.session)?.session?.out.gain.value ?? 0;
  return { clock, music, decks, heard, gainOf, output };
}

test('nothing loads until Music is clicked on', () => {
  const { clock, music } = rig();
  clock.advance(5);
  assert.equal(FakeMedia.made.length, 0);
  music.click(true);
  clock.advance(1);
  // The decks, readied with silence, and one track.
  assert.equal(FakeMedia.made.filter(el => el.src.endsWith('.m4a')).length, 1);
});

test('a hover before the first click starts the first track loading, and the click plays that same element sooner', () => {
  const { clock, music, heard } = rig({ delay: 2 });
  music.warm();
  assert.equal(FakeMedia.made.length, 1);
  const warmed = FakeMedia.made[0];
  assert.ok(warmed?.src.endsWith('/lofi-a.m4a'));
  clock.advance(1.5);
  music.click(true);
  clock.advance(0.6);
  assert.equal(heard()[0]?.el, warmed, 'heard 0.6 s after the click, not 2 s');
  assert.equal(FakeMedia.made.filter(el => el.src.endsWith('.m4a')).length, 1, 'no second download of the track');
});

test('a warm-up that failed before the click loads the track again, and the click is heard', () => {
  const { clock, music, heard } = rig({ delay: 0.5 });
  music.warm();
  const warmed = FakeMedia.made[0];
  assert.ok(warmed);
  // Its fetch failed while the connection was down; it's back by the click.
  warmed.error = { code: 2 };
  clock.advance(1);
  music.click(true);
  clock.advance(0.6);
  assert.equal(heard().length, 1, 'heard, not on and silent');
  assert.equal(music.nowPlaying?.loading, false);
});

test('warming does nothing once Music has played', () => {
  const { clock, music } = rig();
  music.click(true);
  clock.advance(1);
  const made = FakeMedia.made.length;
  music.warm();
  assert.equal(FakeMedia.made.length, made);
});

test('a recorded track rises from its first sound, not the click', () => {
  const FLOOR = 10 ** (-24 / 20), HALFWAY = 10 ** (-12 / 20);
  const { clock, music, output } = rig({ delay: 3 });
  music.click(true);
  clock.advance(2.9);
  assert.ok(Math.abs(output() - FLOOR) < 1e-3, 'still 24 dB down while it loads');
  clock.advance(0.1 + 0.5);
  assert.ok(Math.abs(output() - HALFWAY) < 1e-3, 'halfway up 0.5 s after the first sound');
  clock.advance(0.5);
  assert.ok(Math.abs(output() - 1) < 1e-3, 'full 1 s after the first sound');
});

test('switching channels faster than the fades finish ends with the last one playing', () => {
  for (const gap of [0, 0.05, 0.2, 0.5]) {
    const { clock, music, heard } = rig();
    music.click(true);
    clock.advance(gap);
    for (const channel of ['ambient', 'chillstep', 'house', 'lofi', 'ambient'] as const) {
      music.setGenre(channel);
      clock.advance(gap);
    }
    clock.advance(RELEASE + 1);
    const playing = heard();
    assert.equal(playing.length, 1, `gap ${gap}: ${playing.length} tracks heard`);
    assert.match(playing[0]?.el.src ?? '', /^\/ambient-/, `gap ${gap}`);
    assert.equal(music.nowPlaying?.loading, false, `gap ${gap}`);
  }
});

test('a channel switched away from that starts late never takes over what is playing', () => {
  const { clock, music, heard } = rig({ delay: src => (src.startsWith('/lofi-') ? 1 : 0.1) });
  music.click(true);
  clock.advance(0.1);
  music.setGenre('ambient');
  clock.advance(2);
  assert.equal(music.nowPlaying?.genre, 'ambient');
  assert.equal(music.nowPlaying?.loading, false);
  assert.ok(heard().every(deck => deck.el.src.startsWith('/ambient-')));
});

test('pausing and playing over and over ends playing', () => {
  const { clock, music, heard } = rig();
  for (let i = 0; i < 12; i++) {
    music.click(!music.on);
    clock.advance(0.08);
  }
  if (!music.on) music.click(true);
  clock.advance(RELEASE + 1);
  assert.equal(heard().length, 1);
  music.click(false);
  clock.advance(RELEASE + 1);
  assert.equal(heard().length, 0);
});

test('random clicks, channel changes and skips always settle on one track of the chosen channel', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const random = seeded(seed * 104729);
    const { clock, music, decks, heard } = rig({ length: 8 + random() * 30, delay: random() < 0.3 ? random() * 3 : 0.1 });
    for (let i = 0; i < 25; i++) {
      const roll = random();
      if (roll < 0.3) music.click(!music.on);
      else if (roll < 0.7) music.setGenre(CHANNELS[Math.floor(random() * CHANNELS.length)] ?? 'lofi');
      else if (roll < 0.8) music.skip(random() < 0.5 ? 1 : -1);
      clock.advance(random() < 0.8 ? random() * 0.4 : random() * 30);
      assert.ok(decks().length <= 3, `seed ${seed}: ${decks().length} decks`);
    }
    if (!music.on) music.click(true);
    clock.advance(RELEASE + 4);
    // One track, or two mid-crossfade, all of the chosen channel.
    const playing = heard();
    const say = `seed ${seed} at ${clock.now.toFixed(2)}: ${playing.map(deck => `${deck.el.src} at ${deck.gain.gain.value.toFixed(2)}`).join(', ') || 'nothing'} heard, ${music.chosen} chosen`;
    assert.ok(playing.length === 1 || playing.length === 2, say);
    assert.ok(playing.every(deck => deck.el.src.startsWith(`/${music.chosen}-`)), say);
  }
});

test('the next track loads ahead, and the crossfade starts at the mix point', () => {
  const { clock, music, heard, gainOf } = rig({ length: 30, delay: 3 });
  music.click(true);
  clock.advance(3.1);
  const first = heard()[0]?.el.src ?? '';
  const second = first.endsWith('-a.m4a') ? first.replace('-a.m4a', '-b.m4a') : first.replace('-b.m4a', '-a.m4a');
  const mix = clock.now - 0.1 + 30 - 4;
  clock.advance(mix - clock.now - 0.5);
  // Loaded already, still silent.
  assert.ok(FakeMedia.made.some(el => el.src === second && !Number.isNaN(el.duration)), 'the next track did not load ahead');
  assert.equal(gainOf(new RegExp(`^${second}$`)), 0);
  clock.advance(2.5);
  // Two seconds in: one falling, one rising.
  const out = gainOf(new RegExp(`^${first}$`)), into = gainOf(new RegExp(`^${second}$`));
  assert.ok(out > 0.2 && out < LEVEL - 0.2, `outgoing at ${out.toFixed(2)}`);
  assert.ok(into > 0.2 && into < LEVEL - 0.2, `incoming at ${into.toFixed(2)}`);
  clock.advance(3);
  assert.deepEqual(heard().map(deck => deck.el.src), [second]);
  assert.ok(Math.abs(gainOf(new RegExp(`^${second}$`)) - LEVEL) < 1e-3);
});

test('a track slow to start keeps the one before at its level until it plays', () => {
  const { clock, music, heard, gainOf } = rig({ length: 60, delay: 5 });
  music.click(true);
  clock.advance(5.5);
  const first = heard()[0]?.el.src ?? '';
  // Back a track: nothing loaded it ahead.
  music.skip(-1);
  clock.advance(3);
  assert.deepEqual(heard().map(deck => deck.el.src), [first]);
  assert.ok(Math.abs(gainOf(new RegExp(`^${first}$`)) - LEVEL) < 1e-3, 'the playing track faded before the next one started');
  clock.advance(2.5 + 1.2 + 0.3);
  const now = heard();
  assert.equal(now.length, 1);
  assert.notEqual(now[0]?.el.src, first);
});

test('a channel starts at its first track, then resumes where it paused', () => {
  const { clock, music } = rig();
  music.click(true);
  clock.advance(5);
  assert.equal(music.nowPlaying?.track.id, 'lofi-a');
  const paused = music.position()?.time ?? 0;
  music.click(false);
  clock.advance(RELEASE + 1);
  music.click(true);
  clock.advance(1);
  assert.equal(music.nowPlaying?.track.id, 'lofi-a');
  assert.ok((music.position()?.time ?? 0) >= paused, 'from where it paused');
});

test('a new library starts afresh, even while a session of the old one fades', () => {
  const { clock, music } = rig();
  music.click(true);
  clock.advance(2);
  music.skip();
  clock.advance(5);
  assert.equal(music.nowPlaying?.track.id, 'lofi-b');
  // The studio's source switch: a new library, then a new session.
  const fresh: Library = { lofi: ['x', 'y'].map(take => ({ id: `new-${take}`, title: take, src: `/new-${take}.m4a`, lufs: -17 })) };
  FakeMedia.lengths = { ...FakeMedia.lengths, '/new-x.m4a': 60, '/new-y.m4a': 60 };
  music.setLibrary(fresh);
  music.click(false);
  music.click(true);
  clock.advance(2);
  assert.equal(music.nowPlaying?.track.id, 'new-x');
  assert.ok((music.position()?.time ?? Infinity) < 3, 'from its beginning');
});

test('the same tracks in a new library keep their place', () => {
  const { clock, music } = rig();
  music.click(true);
  clock.advance(2);
  // The studio rebuilds its library whenever a pick is saved: equal tracks, new arrays.
  const copy = (): Library => Object.fromEntries(CHANNELS.map(channel => [channel, ['a', 'b'].map(take => ({ id: `${channel}-${take}`, title: take, src: `/${channel}-${take}.m4a`, lufs: -17 }))]));
  music.setLibrary(copy());
  music.skip();
  clock.advance(5);
  music.setLibrary(copy());
  assert.equal(music.nowPlaying?.track.id, 'lofi-b');
  const paused = music.position()?.time ?? 0;
  music.click(false);
  clock.advance(RELEASE + 1);
  music.click(true);
  clock.advance(1);
  assert.equal(music.nowPlaying?.track.id, 'lofi-b', 'resumes the second track');
  assert.ok((music.position()?.time ?? 0) >= paused, 'from where it paused');
});

test('skip plays the next track in the same channel', () => {
  const { clock, music } = rig();
  music.click(true);
  clock.advance(2);
  music.skip();
  clock.advance(2);
  assert.equal(music.nowPlaying?.genre, 'lofi');
  assert.equal(music.nowPlaying?.track.id, 'lofi-b');
  music.skip();
  clock.advance(2);
  assert.equal(music.nowPlaying?.track.id, 'lofi-a', 'and round again');
});

// The Music button's loading arc runs while Music is on and the track is loading (MusicControl).
test('the first song is loading from the click until its first sound, through a track that will not load', () => {
  const { clock, music, heard } = rig({ delay: 1.5, fails: src => src.endsWith('/lofi-a.m4a') });
  music.click(true);
  clock.advance(0.5);
  assert.equal(music.on, true);
  assert.equal(music.nowPlaying?.loading, true, 'loading after the click');
  clock.advance(1.2);
  assert.equal(music.nowPlaying?.track.id, 'lofi-b', 'the track that failed was skipped');
  assert.equal(music.nowPlaying?.loading, true, 'and the next is still loading');
  clock.advance(1.5);
  assert.equal(heard().length, 1);
  assert.equal(music.nowPlaying?.loading, false, 'until the first sound');
});

test('when no track will load, Music turns off, and plays once they load again', () => {
  let offline = true;
  const { clock, music, heard } = rig({ fails: () => offline });
  music.click(true);
  clock.advance(2);
  assert.equal(music.on, false, 'it gives up instead of showing Pause over silence');
  clock.advance(RELEASE + 1);
  offline = false;
  music.click(true);
  clock.advance(1);
  assert.equal(music.on, true);
  assert.equal(heard().length, 1);
});

test('a track freed before it starts leaves nothing waiting on its deck', () => {
  const { clock, music, decks } = rig({ delay: 5 });
  for (let i = 0; i < 12; i++) {
    music.click(!music.on);
    clock.advance(0.3);
  }
  if (music.on) music.click(false);
  clock.advance(RELEASE + 1);
  assert.equal(decks().reduce((sum, deck) => sum + deck.el.waiting, 0), 0);
});

test('recorded playback defers reverb impulse and noise buffers until a headline pluck needs reverb', () => {
  const clock = new FakeClock();
  const ctx = new FakeAudioContext(clock);
  let buffers = 0;
  const orig = ctx.createBuffer.bind(ctx);
  ctx.createBuffer = (channels, length, sampleRate) => {
    buffers += 1;
    return orig(channels, length, sampleRate);
  };
  FakeMedia.clock = clock;
  FakeMedia.delay = () => 0.1;
  FakeMedia.fails = () => false;
  FakeMedia.made = [];
  FakeMedia.lengths = { '/lofi-a.m4a': 60 };
  const music = new Music(() => new Synth(ctx as unknown as AudioContext), clock, 'lofi');
  music.setLibrary({ lofi: [{ id: 'lofi-a', title: 'a', src: '/lofi-a.m4a', lufs: -17 }] });
  music.click(true);
  clock.advance(1);
  assert.equal(buffers, 0, 'opening recorded music builds no synth noise or reverb impulse');
  music.pluck(0, 0.8, 0.5);
  assert.equal(buffers, 1, 'the first pluck builds the reverb impulse once');
  music.pluck(1, 0.8, 0.5);
  assert.equal(buffers, 1, 'later plucks reuse the cached impulse');
});

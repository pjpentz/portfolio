// The site's music: generative tracks to work to, and a plucked voice the lab's
// headline plays. Everything is synthesized with Web Audio, so it needs no files
// and the plucks never clash: each takes its note from the chord that's playing,
// in a voice that suits the track. Sound starts only from a click on the Music
// control, fades in, and stops when the visitor turns it off (synthesized music
// also stops when the page is hidden). A genre with recorded tracks in the library
// plays those instead (see Recorded tracks below): the site's four channels, Lo-fi,
// Ambient, Chillstep and Deep house, all do. The lab can switch to the others.
//
// When it plays, stops and crossfades is music-lifecycle.ts's job alone. This file
// is the sound: each time music plays is a session with its own output, and every
// voice, the reverb and the echo reach the speakers through it. Fading a session
// fades the track, then that output, so the reverb and echo tails die a moment
// later; releasing it stops every voice still scheduled, so nothing rings on and
// nothing from it comes back on the next play.
//
//   Lo-fi      86 bpm. Swung boom-bap drums with some grit, electric piano on a wobbling
//              tape, a round bass, a little melody every other bar, vinyl hiss.
//   Chillwave  102 bpm. Soft four-on-the-floor, claps, shakers, pumping saw pads and a
//              sixteenth-note arpeggio through an echo.
//   Chillstep  72 bpm, half time. A deep sub, a slow wobble, wide pads, a big snare on
//              three and bell notes in the echo.
//   Ambient    60 bpm. Slow pads and the occasional bell, no drums.
//   Noise      Soft brown noise, like distant rain. No chords; plucks use a pentatonic.
//   Deep house 120 bpm. Chillwave's kit, faster and in B minor: a stand-in until the
//              player's recorded house tracks play.
//
// Plucks: Lo-fi plays electric piano, Chillwave and Deep house a synth pluck,
// Chillstep a bell, and Ambient and Noise a plucked string. All in D major or its
// relative, B minor.
//
// Levels (Patrick, October 13, 2026), measured by rendering offline and reading
// loudness as streaming services do (LUFS, K-weighted and gated). Lo-fi plays at
// about −17 LUFS, a little under a video at the same system volume, so it's
// comfortable at whatever level the visitor already listens. It rises from 24 dB
// down over FADE_IN, evenly in decibels, so it's heard at once and never starts
// loud. A recorded track rises from its first sound, not the click, so one that
// took a while to load still comes in gently. A pluck lands about 4 LU over the music. Plucks reach the speakers on
// their own path, past the music's compressor, and the music doesn't dip under
// them, so hovering the headline never makes the music quieter. A limiter after
// both catches the rare peak.
//
// Recorded tracks. Given a library, a genre that has tracks in it plays them instead
// of synthesizing: one after another from its first, each overlapping the
// next by XFADE, each turned to TARGET_LUFS from its measured loudness. They're
// already mastered, so they skip the synth's compressor and meet the plucks at the
// limiter. They stream through a few audio elements (decks) that last as long as
// the page, readied on the first click, so Safari lets later tracks start without
// one. A genre remembers where it stopped, so turning Music off and on, or switching
// away and back, carries on from there. Like a DJ, it mixes each track in at its
// start and out at its end, where the track sets them, so a long fade to silence
// never leaves a dip between two tracks. The next track starts loading PREPARE
// seconds before it's due, and a crossfade begins only once it's playing, so a slow
// network delays the mix instead of leaving a gap. When channels change faster than
// the fades finish and every deck is busy, a new track takes the deck of one that's
// fading out. Plucks take their notes from the track's chords where it lists them,
// otherwise from its scale.

import { FADE_OUT, MusicLifecycle, type MusicAudio, type Timers } from './music-lifecycle.ts';

export const GENRES = ['lofi', 'chillwave', 'chillstep', 'ambient', 'noise', 'house'] as const;
export type Genre = (typeof GENRES)[number];
export const GENRE_NAMES: Record<Genre, string> = { lofi: 'Lo-fi', chillwave: 'Chillwave', chillstep: 'Chillstep', ambient: 'Ambient', noise: 'Noise', house: 'Deep house' };

type Voice = 'keys' | 'synth' | 'bell' | 'string';
type Chord = readonly number[]; // MIDI notes; the first is the root
type Track = { bpm: number; chords: readonly Chord[]; voice: Voice };

const PENTATONIC: Chord = [62, 64, 66, 69, 71];
export const TRACKS: Record<Genre, Track> = {
  lofi: { bpm: 86, voice: 'keys', chords: [[50, 54, 57, 61, 64], [47, 50, 54, 57, 61], [43, 47, 50, 54, 57], [45, 50, 52, 55, 59]] },
  chillwave: { bpm: 102, voice: 'synth', chords: [[50, 54, 57, 61], [54, 57, 61, 64], [55, 59, 62, 66], [57, 61, 64, 71]] },
  chillstep: { bpm: 72, voice: 'bell', chords: [[47, 50, 54, 61], [43, 50, 54, 59], [50, 54, 57, 62], [45, 52, 57, 61]] },
  ambient: { bpm: 60, voice: 'string', chords: [[50, 54, 57, 61], [47, 50, 54, 57], [43, 47, 50, 54], [45, 50, 52, 55]] },
  noise: { bpm: 60, voice: 'string', chords: [PENTATONIC] },
  house: { bpm: 120, voice: 'synth', chords: [[47, 50, 54, 57], [43, 47, 50, 54], [50, 54, 57, 61], [45, 49, 52, 57]] },
};
const LEVEL = 0.5;
/**
 * Seconds: the music rises from FADE_FLOOR to full over this when it starts. One,
 * down from two (December 3, 2026): it reaches full sooner, and with the rise now
 * at a track's first sound, a slow start no longer ends the rise in silence.
 */
const FADE_IN = 1;
/** Seconds: the same rise when it takes over from music still sounding, as on a genre change. */
const CROSSFADE_IN = 0.6;
/** Where a fade-in starts: 24 dB down, quiet but heard from the click. */
const FADE_FLOOR = 10 ** (-24 / 20);
/** The plucks' level: one lands about 4 LU over the music, 2.6 dB louder than before October 13. */
const PLUCK_LEVEL = 2.6;
/** The trim after the limiter, which keeps peaks under full scale. */
const CEILING = 0.84;
/** Recorded tracks play at the synth's Lo-fi level (progress, P2). */
const TARGET_LUFS = -17;
/** A track with no measured loudness is taken to be mastered this loud. */
const ASSUMED_LUFS = -14;
/** Seconds a recorded track overlaps the next. */
const XFADE = 4;
/** Seconds a skip to the next track takes. */
const SKIP = 1.2;
/** Seconds before a track's mix point that the next one starts loading, so the crossfade can begin on time. */
const PREPARE = 20;
/** Seconds of fade when a track has to stop at once: it ended, or wouldn't load. */
const CUT = 0.05;
/** Audio elements kept for recorded tracks: one playing, the next loading or fading in, one for a genre change mid-crossfade. */
const DECKS = 3;
/** Notes for plucks over a recorded track that lists no chords or scale: D major's pentatonic, an octave under PENTATONIC. */
const RECORDED_SCALE: Chord = [50, 52, 54, 57, 59];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const beatOf = (genre: Genre) => 60 / TRACKS[genre].bpm;
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)] as T;
/** The same tracks in the same order, whichever library holds them. */
const sameTracks = (a: readonly RecordedTrack[] = [], b: readonly RecordedTrack[] = []) => a.length === b.length && a.every((track, i) => track.id === b[i]?.id);

type Loop = { src: AudioBufferSourceNode; gain: GainNode };

/** A recorded track, played instead of its genre's synth once it's in the library. */
export type RecordedTrack = {
  id: string;
  title: string;
  src: string;
  /** Its measured loudness; it plays at TARGET_LUFS. */
  lufs?: number | null;
  /** The notes plucks use where no chord is listed: MIDI, one octave from the third under middle C. */
  scale?: readonly number[];
  /** Its chords, each from `at` seconds into the track, for plucks. */
  chords?: readonly { at: number; notes: readonly number[] }[];
  /** Seconds: where it's mixed in and out, past a near-silent start and before a long fade. */
  start?: number;
  end?: number;
};

/** Recorded tracks by genre. */
export type Library = Partial<Record<Genre, readonly RecordedTrack[]>>;

/** The recorded track playing, for the player. `loading` until the session's first sound; later tracks start while one still plays. */
export type NowPlaying = { genre: Genre; track: RecordedTrack; index: number; loading: boolean };

/** An audio element wired into the graph once, lent to one session at a time. */
type Deck = {
  el: HTMLAudioElement;
  gain: GainNode;
  session: Session | null;
  /** Changes whenever the deck is lent or freed, so a late event about an old track does nothing. */
  token: number;
  /** When its fade out finishes, on the audio clock. */
  until: number;
  /** Takes back the wait for the current track to start, so a track freed before it plays holds nothing. */
  starting: AbortController | null;
};

/** A session's recorded tracks: the one playing and those still fading out. */
type Recorded = {
  tracks: readonly RecordedTrack[];
  index: number;
  deck: Deck | null;
  /** The next track, loading ahead of the mix point. */
  next: { deck: Deck; index: number } | null;
  /**
   * Tracks on their way out: fading, or, during a crossfade, still at their level
   * until the track replacing them starts (`until` is Infinity while they wait).
   */
  leaving: Set<Deck>;
  /** Set when the session fades, so it never moves on to another track. */
  stopped: boolean;
  /** Set at the session's first sound. */
  heard: boolean;
  /** Seconds the session takes to rise from FADE_FLOOR, from its first sound. */
  rise: number;
  failures: number;
};

/** Everything one session made. Instruments play into it; releasing it stops all of it. */
export type Session = {
  genre: Genre;
  /** Its output into master: every voice, the reverb and the echo reach the speakers through it. */
  out: GainNode;
  /** Its plucks, which reach the speakers past the music's compressor. */
  plucks: GainNode;
  bus: GainNode; // the track
  drums: GainNode; // drums, through a little grit for Lo-fi
  pump: GainNode; // pads and keys, pumped by the kick
  verb: ConvolverNode;
  echo: DelayNode;
  wobble: GainNode; // tape wobble, in cents, for Lo-fi keys
  bed: Loop | null; // the noise bed
  hiss: Loop | null; // the vinyl hiss
  nodes: AudioNode[];
  voices: Set<AudioScheduledSourceNode>;
  /** When its first bar plays, on the audio clock; chords count from here. */
  start: number;
  nextBar: number;
  bar: number;
  /** Its recorded tracks; null when it synthesizes. */
  recorded: Recorded | null;
};

/** The sound: Web Audio sessions and the instruments that play into them. */
export class Synth implements MusicAudio<Genre, Session> {
  private readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly plucked: GainNode; // every session's plucks, past the music's compressor
  private readonly sounding = new Set<Session>(); // opened and not yet released
  private readonly meter: AnalyserNode; // what the Music control's bars move to
  private readonly bins: Uint8Array<ArrayBuffer>;
  private readonly scope: AnalyserNode; // a finer, quicker reading for the music's visual (analysis.ts)
  private readonly lfo: OscillatorNode; // the tape wobble's
  private noiseBuf: AudioBuffer | null = null; // created on first synthesized percussion hit
  private roomBuf: AudioBuffer | null = null; // the reverb's impulse, created on first synth session or pluck
  private readonly beds = new Map<string, AudioBuffer>(); // the noise bed and the vinyl hiss, made once
  private readonly plucks = new Map<string, AudioBuffer>();
  private readonly direct: GainNode; // recorded tracks, past the music's compressor
  private readonly decks: Deck[] = [];
  private readonly resumeAt = new Map<Genre, { index: number; time: number }>();
  private tracks: Library = {};
  /**
   * Recorded tracks by genre; a genre in it plays them instead of synthesizing. A
   * genre whose tracks change starts afresh; the same tracks, in a new library, keep
   * their place.
   */
  get library(): Library { return this.tracks; }
  set library(library: Library) {
    for (const genre of this.resumeAt.keys()) {
      if (!sameTracks(this.tracks[genre], library[genre])) this.resumeAt.delete(genre);
    }
    this.tracks = library;
  }
  /** Hears each recorded track start, and again when it's first heard. */
  onTrack: (playing: NowPlaying) => void = () => {};
  /** Hears a recorded session give up because none of its tracks will load, as when the visitor is offline. */
  onGiveUp: () => void = () => {};

  constructor(ctx: AudioContext = new AudioContext({ latencyHint: 'interactive' })) {
    this.ctx = ctx;
    // The last stage: a limiter that catches the rare peak where a pluck lands on a
    // loud beat, so nothing clips. It sits after the music's own compressor, so a
    // pluck never presses the music down. Like every DynamicsCompressorNode it adds
    // makeup gain and lets a fast peak overshoot a little, so a trim after it keeps
    // the loudest sample about 1.5 dB under full scale.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.1;
    limiter.connect(this.gain(CEILING, ctx.destination));
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -18;
    glue.ratio.value = 3;
    glue.attack.value = 0.01;
    glue.release.value = 0.2;
    glue.connect(limiter);
    this.master = ctx.createGain();
    this.master.gain.value = 1;
    this.master.connect(glue);
    this.plucked = ctx.createGain();
    this.plucked.gain.value = PLUCK_LEVEL;
    this.plucked.connect(limiter);
    this.direct = this.gain(1, limiter);
    this.meter = ctx.createAnalyser();
    this.meter.fftSize = 256;
    this.meter.smoothingTimeConstant = 0.72;
    // Wide enough that the bass never pins at the top.
    this.meter.minDecibels = -85;
    this.meter.maxDecibels = -5;
    this.bins = new Uint8Array(this.meter.frequencyBinCount);
    this.master.connect(this.meter);
    this.plucked.connect(this.meter);
    this.direct.connect(this.meter);
    // Fine enough to tell a kick from a bass note, and barely smoothed, so a beat
    // shows the frame it lands; the visual does its own easing.
    this.scope = ctx.createAnalyser();
    this.scope.fftSize = 2048;
    this.scope.smoothingTimeConstant = 0.3;
    this.scope.minDecibels = -90;
    this.scope.maxDecibels = -10;
    this.master.connect(this.scope);
    this.direct.connect(this.scope);
    this.lfo = ctx.createOscillator();
    this.lfo.frequency.value = 0.55;
    this.lfo.start();
  }

  private getRoom() {
    return (this.roomBuf ??= this.impulse(3.4));
  }

  private getNoise() {
    return (this.noiseBuf ??= this.whiteNoise(2));
  }

  /** Low, middle and high energy, 0–1, for the lab's icons. The music's own visuals read the finer spectrum (analysis.ts). */
  levels(): [number, number, number] {
    this.meter.getByteFrequencyData(this.bins);
    const band = (from: number, to: number) => {
      let sum = 0;
      for (let i = from; i < to; i++) sum += this.bins[i] ?? 0;
      return sum / (to - from) / 255;
    };
    return [band(1, 5), band(5, 14), band(14, 40)];
  }

  /** The spectrum now, a byte per bin (1,024 of them), into `bins`. Returns each bin's width in Hz. */
  spectrum(bins: Uint8Array<ArrayBuffer>) {
    this.scope.getByteFrequencyData(bins);
    return this.ctx.sampleRate / this.scope.fftSize;
  }

  /** Moves a recorded session `step` tracks on (back, when negative), quickly. */
  skip(s: Session, step = 1) {
    if (s.recorded && !s.recorded.stopped) this.advance(s, SKIP, step);
  }

  /** Where a recorded session is in its track, with the track's mix points; null for synthesized music or before it knows. */
  position(s: Session) {
    const recorded = s.recorded, el = recorded?.deck?.el, track = recorded?.tracks[recorded.index];
    if (!recorded || !el || !track || !Number.isFinite(el.duration)) return null;
    return { time: el.currentTime, start: track.start ?? 0, end: Math.min(track.end ?? el.duration, el.duration), index: recorded.index, count: recorded.tracks.length };
  }

  /** Jumps a recorded session's track to `time` seconds. */
  seek(s: Session, time: number) {
    const el = s.recorded?.deck?.el;
    if (el) el.currentTime = Math.max(0, time);
  }

  /**
   * A pluck from the headline, sounded the moment the pointer meets a line. Lines run
   * top to bottom like a harp's strings, high to low, each on a tone of the session's
   * chord; `x` (0–1) picks a neighbouring tone and pans it. It plays on its own
   * path, so the track keeps its level.
   */
  pluck(s: Session, line: number, strength: number, x: number) {
    const ctx = this.ctx, now = ctx.currentTime, track = TRACKS[s.genre];
    const chord = this.chordAt(s, now);
    const tones = [...chord, ...chord.map(m => m + 12), ...chord.map(m => m + 24)].sort((a, b) => a - b);
    const i = Math.max(0, Math.min(tones.length - 1, tones.length - 1 - line * 2 + Math.round((x - 0.5) * 2)));
    const midi = tones[i] ?? 62, vel = 0.35 + 0.65 * Math.min(1, strength);
    const pan = ctx.createStereoPanner();
    pan.pan.value = (x - 0.5) * 0.8;
    if (!s.verb.buffer) s.verb.buffer = this.getRoom();
    pan.connect(s.plucks);
    pan.connect(s.verb);
    if (track.voice === 'keys') this.keys(s, now, midi, vel * 1.4, 0.9, pan);
    else if (track.voice === 'synth') { this.synthPluck(s, now, midi, vel, pan); pan.connect(s.echo); }
    else if (track.voice === 'bell') { this.bell(s, now, midi, vel * 1.6, pan); pan.connect(s.echo); }
    else this.string(s, now, midi, vel, pan);
  }

  // The lifecycle's side (music-lifecycle.ts) -------------------------------------

  now() { return this.ctx.currentTime; }

  /** An audio element warmed before the first click (Music.warm), for resume() to make the first deck. */
  private adopted: HTMLAudioElement | null = null;
  /** The deck made from it, until the first track plays. */
  private warmDeck: Deck | null = null;

  /** Takes an audio element already fetching the first track's start; resume() makes it the first deck. */
  adopt(el: HTMLAudioElement) {
    this.adopted = el;
  }

  /** Wakes the audio thread. With recorded tracks to play, it also readies the decks while there's a click to ready them with. */
  resume() {
    // A refusal (a closed context, a media key with no click behind it) leaves Music
    // silent until the next click; it isn't an error worth reporting.
    this.ctx.resume().catch(() => {});
    if (Object.keys(this.library).length === 0 || typeof Audio === 'undefined') return;
    while (this.decks.length < DECKS) {
      const warmed = this.adopted;
      this.adopted = null;
      const deck = this.deck(warmed ?? undefined);
      // The warmed deck plays its own track, at no level, until play() lends it; it
      // needs the click as much as the others do.
      if (warmed) this.warmDeck = deck;
      else deck.el.src = silence();
      deck.el.play().then(() => { if (!deck.session) deck.el.pause(); }, () => { /* a track took it over first */ });
    }
  }

  suspend() { this.ctx.suspend().catch(() => {}); }

  /**
   * A new session of `genre`, its first bar a moment from now. It rises from
   * FADE_FLOOR evenly in decibels: over FADE_IN when it starts the music, over
   * CROSSFADE_IN when it takes over from a session still sounding. With recorded
   * tracks, it picks up where the genre last stopped, or at its first track.
   */
  open(genre: Genre) {
    const tracks = this.library[genre] ?? [];
    const s = this.session(genre, tracks), now = this.ctx.currentTime;
    const seconds = this.sounding.size > 0 ? CROSSFADE_IN : FADE_IN;
    this.sounding.add(s);
    s.bus.gain.setValueAtTime(s.recorded ? 1 : LEVEL, now);
    s.out.gain.setValueAtTime(FADE_FLOOR, now);
    // Recorded tracks rise from their first sound (play()), synthesized music from now.
    if (s.recorded) s.recorded.rise = seconds;
    else s.out.gain.exponentialRampToValueAtTime(1, now + seconds);
    s.start = s.nextBar = now + 0.06;
    s.echo.delayTime.setValueAtTime(beatOf(genre) * 0.75, now);
    if (s.recorded) {
      const at = this.resumeAt.get(genre) ?? { index: 0, time: 0 };
      this.play(s, at.index, at.time, 0);
      return s;
    }
    s.wobble.gain.setValueAtTime(genre === 'lofi' ? 7 : 0, now);
    this.setBed(s, genre === 'noise' ? 0.8 : genre === 'ambient' ? 0.05 : 0);
    this.setHiss(s, genre === 'lofi' ? 0.05 : 0);
    return s;
  }

  /** Plays every bar that starts within the next 0.3 s, or, for recorded tracks, moves on near a track's end. */
  schedule(s: Session) {
    if (s.recorded) {
      this.check(s);
      return;
    }
    const bar = beatOf(s.genre) * 4;
    while (s.nextBar < this.ctx.currentTime + 0.3) {
      this.playBar(s, s.nextBar, s.bar);
      s.nextBar += bar;
      s.bar += 1;
    }
  }

  /**
   * The track and its plucks fade first, then the session's output, so the reverb
   * and echo tails die a moment later. The output holds where its fade-in had got
   * to, since cancelling a ramp still under way would make it jump.
   */
  fade(s: Session) {
    const now = this.ctx.currentTime, out = s.out.gain.value;
    const recorded = s.recorded;
    if (recorded) {
      recorded.stopped = true;
      // Only while its genre still has these tracks: a session of tracks since
      // replaced keeps its place to itself, so the new ones start afresh.
      if (recorded.deck && sameTracks(recorded.tracks, this.tracks[s.genre])) this.resumeAt.set(s.genre, { index: recorded.index, time: recorded.deck.el.currentTime });
      // Nothing will play the next track now; its deck is free for whatever does.
      if (recorded.next) this.free(recorded.next.deck);
      recorded.next = null;
    }
    this.ramp(s.bus.gain, 0, FADE_OUT, now);
    this.ramp(s.bed?.gain.gain, 0, FADE_OUT, now);
    this.ramp(s.hiss?.gain.gain, 0, FADE_OUT, now);
    this.ramp(s.plucks.gain, 0, FADE_OUT, now);
    s.out.gain.cancelScheduledValues(now);
    s.out.gain.setValueAtTime(out, now);
    this.ramp(s.out.gain, 0, FADE_OUT, now + FADE_OUT);
  }

  /** Stops every voice still scheduled, even those not yet started, and lets the session's nodes go. */
  release(s: Session) {
    this.sounding.delete(s);
    s.voices.forEach(v => { try { v.stop(); } catch { /* never started */ } });
    s.nodes.forEach(n => n.disconnect());
    this.lfo.disconnect(s.wobble);
    const recorded = s.recorded;
    if (recorded) {
      // Only decks still its own: another session may have taken one already.
      for (const deck of [recorded.deck, recorded.next?.deck, ...recorded.leaving]) if (deck?.session === s) this.free(deck);
      recorded.deck = null;
      recorded.next = null;
      recorded.leaving.clear();
    }
  }

  // Sessions -----------------------------------------------------------------------

  /**
   * A fresh output, track bus, drum and pad chains, reverb and echo, wired as they
   * always are, all into one output. A recorded session's output skips the compressor.
   */
  private session(genre: Genre, tracks: readonly RecordedTrack[] = []): Session {
    const ctx = this.ctx;
    const nodes: AudioNode[] = [];
    const keep = <T extends AudioNode>(node: T) => { nodes.push(node); return node; };
    const out = keep(this.gain(1, tracks.length > 0 ? this.direct : this.master));
    const plucks = keep(this.gain(1, this.plucked));
    const bus = keep(this.gain(0, out));
    const pump = keep(this.gain(1, bus));
    const grit = keep(ctx.createWaveShaper());
    grit.curve = gritCurve();
    const drumTone = keep(this.filter('lowpass', 7000));
    const drums = keep(ctx.createGain());
    drums.connect(grit).connect(drumTone).connect(bus);
    const verb = keep(ctx.createConvolver());
    if (tracks.length === 0) verb.buffer = this.getRoom();
    verb.connect(keep(this.gain(0.32, out)));
    // An echo a dotted eighth long, darkening as it repeats.
    const echo = keep(ctx.createDelay(2));
    const feedback = keep(this.gain(0.38)), dark = keep(this.filter('lowpass', 2400));
    echo.connect(dark).connect(feedback).connect(echo);
    dark.connect(keep(this.gain(0.5, out)));
    // Its own wobble, so a fading session's keys keep theirs. Lo-fi keys disconnect
    // from it as each ends; releasing the session takes it off the LFO.
    const wobble = this.gain(0);
    this.lfo.connect(wobble);
    const recorded = tracks.length > 0 ? { tracks, index: 0, deck: null, next: null, leaving: new Set<Deck>(), stopped: false, heard: false, rise: FADE_IN, failures: 0 } : null;
    return { genre, out, plucks, bus, drums, pump, verb, echo, wobble, bed: null, hiss: null, nodes, voices: new Set(), start: 0, nextBar: 0, bar: 0, recorded };
  }

  // Recorded tracks ----------------------------------------------------------------

  /**
   * Starts track `index` of a recorded session `time` seconds in. In a crossfade
   * (`over` > 0) it rises from silence once it's actually playing, and the tracks it
   * replaces fade out then, not before, so a slow start never leaves a gap. Otherwise
   * it starts at its level: the session's own fade-in covers it.
   */
  private play(s: Session, index: number, time: number, over: number) {
    const recorded = s.recorded;
    if (!recorded || recorded.stopped) return;
    const i = ((index % recorded.tracks.length) + recorded.tracks.length) % recorded.tracks.length;
    const track = recorded.tracks[i];
    if (!track) return;
    // The track loading ahead, if it's this one.
    const next = recorded.next;
    recorded.next = null;
    const ready = next && next.index === i && time === 0 && !next.deck.el.error ? next.deck : null;
    if (next && !ready) this.free(next.deck);
    const deck = ready ?? this.idleDeck(true);
    if (!deck) return;
    const level = 10 ** ((TARGET_LUFS - (track.lufs ?? ASSUMED_LUFS)) / 20) / CEILING;
    const token = this.lend(deck, s), gain = deck.gain.gain;
    if (over === 0) gain.setValueAtTime(level, this.ctx.currentTime);
    // A deck warmed before the first click already holds this track's start: setting
    // its source again would throw away what it has fetched. Not if that fetch failed:
    // its error came before the deck listened, so a fresh load is the only way on.
    const src = source(track, time > 0 ? time : track.start ?? 0);
    const warm = deck === this.warmDeck && !deck.el.error && deck.el.getAttribute('src') === src;
    this.warmDeck = null;
    if (!ready && !warm) deck.el.src = src;
    recorded.deck = deck;
    recorded.index = i;
    this.onTrack({ genre: s.genre, track, index: i, loading: !recorded.heard });
    deck.starting?.abort();
    const starting = deck.starting = new AbortController();
    deck.el.addEventListener('playing', () => {
      // Only the session's current track: a channel fading out, or a track already
      // skipped past, starting late must not take over what's shown as playing.
      if (deck.token !== token || recorded.stopped || recorded.deck !== deck) return;
      const now = this.ctx.currentTime;
      if (!recorded.heard) {
        s.out.gain.cancelScheduledValues(now);
        s.out.gain.setValueAtTime(FADE_FLOOR, now);
        s.out.gain.exponentialRampToValueAtTime(1, now + recorded.rise);
      }
      recorded.heard = true;
      recorded.failures = 0;
      if (over > 0) {
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(0, now);
        gain.linearRampToValueAtTime(level, now + over);
      }
      recorded.leaving.forEach(waiting => { if (waiting.until === Infinity) this.fadeDeck(waiting, Math.max(over, CUT), now); });
      this.onTrack({ genre: s.genre, track, index: i, loading: false });
    }, { once: true, signal: starting.signal });
    deck.el.play().catch(() => { /* the next click on Music starts it */ });
  }

  /** Near the end of a recorded session's track, loads the next and crossfades into it, and lets finished fades go. */
  private check(s: Session) {
    const recorded = s.recorded;
    if (!recorded) return;
    const now = this.ctx.currentTime;
    recorded.leaving.forEach(deck => {
      // A track waiting for the next to start lets go if it runs out first.
      const waitedOut = deck.until === Infinity && deck.el.ended;
      if (now < deck.until && !waitedOut) return;
      recorded.leaving.delete(deck);
      this.free(deck);
    });
    const el = recorded.deck?.el;
    if (!el || recorded.stopped) return;
    const end = Math.min(recorded.tracks[recorded.index]?.end ?? Infinity, el.duration);
    const left = end - el.currentTime;
    if (el.ended || left <= 0) this.advance(s, 0);
    else if (left < XFADE) this.advance(s, XFADE);
    else if (left < XFADE + PREPARE) this.prepare(s);
  }

  /**
   * Moves a recorded session to the track `step` on from this one (the next, by
   * default). Over a crossfade (`over` > 0) this track keeps playing at its level
   * until the next one starts (play()); otherwise it stops at once.
   */
  private advance(s: Session, over: number, step = 1) {
    const recorded = s.recorded;
    if (!recorded || recorded.stopped) return;
    const deck = recorded.deck;
    if (deck) {
      if (over > 0) deck.until = Infinity;
      else this.fadeDeck(deck, CUT, this.ctx.currentTime);
      recorded.leaving.add(deck);
      recorded.deck = null;
    }
    this.play(s, recorded.index + step, 0, over);
  }

  /** Loads a recorded session's next track ahead of its mix point, on a deck nothing else is using. */
  private prepare(s: Session) {
    const recorded = s.recorded;
    if (!recorded || recorded.stopped || recorded.next) return;
    const index = (recorded.index + 1) % recorded.tracks.length;
    const track = recorded.tracks[index], deck = this.idleDeck(false);
    if (!track || !deck) return;
    this.lend(deck, s);
    deck.el.preload = 'auto';
    deck.el.src = source(track, track.start ?? 0);
    deck.el.load();
    recorded.next = { deck, index };
  }

  /** Fades a deck to silence over `over` seconds from `now`; check() frees it after. */
  private fadeDeck(deck: Deck, over: number, now: number) {
    const gain = deck.gain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0, now + over);
    deck.until = now + over + 0.1;
  }

  /**
   * A deck no session is using, or a new one if there's room. To start a track
   * (`take`) it may also take one from a session that's fading out, then one from a
   * track on its way out or loading ahead: cutting those short beats silence, as
   * when channels change faster than the fades finish.
   */
  private idleDeck(take: boolean): Deck | null {
    const idle = this.decks.find(deck => !deck.session);
    if (idle) return idle;
    if (this.decks.length < DECKS) return this.deck();
    if (!take) return null;
    const sessions = [...this.sounding];
    const from = (s: Session, any: boolean) => {
      const recorded = s.recorded;
      if (!recorded) return null;
      const deck = (any ? recorded.deck : null) ?? recorded.next?.deck ?? recorded.leaving.values().next().value ?? null;
      if (!deck) return null;
      if (recorded.deck === deck) recorded.deck = null;
      if (recorded.next?.deck === deck) recorded.next = null;
      recorded.leaving.delete(deck);
      this.free(deck);
      return deck;
    };
    for (const s of sessions) if (s.recorded?.stopped) { const deck = from(s, true); if (deck) return deck; }
    for (const s of sessions) { const deck = from(s, false); if (deck) return deck; }
    return null;
  }

  /** Lends a deck to a session, silent until its track is set to play. Returns the deck's new token. */
  private lend(deck: Deck, s: Session) {
    const now = this.ctx.currentTime;
    deck.session = s;
    deck.gain.disconnect();
    deck.gain.connect(s.bus);
    deck.gain.gain.cancelScheduledValues(now);
    deck.gain.gain.setValueAtTime(0, now);
    return ++deck.token;
  }

  /**
   * An audio element wired into the graph for good: its source can only be made once.
   * It preloads nothing: a track starts loading when it's played, and streams. One
   * warmed before the first click (`warmed`) keeps what it has fetched.
   */
  private deck(warmed?: HTMLAudioElement): Deck {
    const el = warmed ?? new Audio();
    if (!warmed) el.preload = 'none';
    const gain = this.gain(0);
    this.ctx.createMediaElementSource(el).connect(gain);
    const deck: Deck = { el, gain, session: null, token: 0, until: 0, starting: null };
    // Media events keep coming in a hidden tab, where page timers slow to a crawl.
    const check = () => { if (deck.session) this.check(deck.session); };
    el.addEventListener('timeupdate', check);
    el.addEventListener('ended', check);
    el.addEventListener('error', () => {
      const s = deck.session, recorded = s?.recorded;
      if (!s || !recorded || recorded.deck !== deck || recorded.stopped) return;
      // Skip a track that won't load. When none will, Music turns off, so its button
      // offers Play again instead of showing Pause over silence.
      recorded.failures += 1;
      if (recorded.failures < recorded.tracks.length) this.advance(s, 0);
      else this.onGiveUp();
    });
    this.decks.push(deck);
    return deck;
  }

  /** Stops a deck, takes it out of its session and empties it for the next track. */
  private free(deck: Deck) {
    deck.starting?.abort();
    deck.starting = null;
    deck.token += 1;
    deck.session = null;
    deck.until = 0;
    deck.el.preload = 'none';
    deck.el.pause();
    deck.el.removeAttribute('src');
    deck.el.load();
    deck.gain.disconnect();
  }

  /** A voice of the session: releasing the session stops it, even before it starts. */
  private voice<T extends AudioScheduledSourceNode>(s: Session, node: T): T {
    s.voices.add(node);
    node.addEventListener('ended', () => s.voices.delete(node));
    return node;
  }

  private osc(s: Session) { return this.voice(s, this.ctx.createOscillator()); }
  private source(s: Session) { return this.voice(s, this.ctx.createBufferSource()); }

  private chordAt(s: Session, time: number) {
    const recorded = s.recorded;
    if (recorded) {
      const track = recorded.tracks[recorded.index], at = recorded.deck?.el.currentTime ?? 0;
      return track?.chords?.filter(chord => chord.at <= at).at(-1)?.notes ?? track?.scale ?? RECORDED_SCALE;
    }
    const chords = TRACKS[s.genre].chords;
    return chords[Math.floor(Math.max(0, time - s.start) / (beatOf(s.genre) * 4)) % chords.length] ?? PENTATONIC;
  }

  private playBar(s: Session, t: number, n: number) {
    const B = beatOf(s.genre), track = TRACKS[s.genre];
    const chord = track.chords[n % track.chords.length] ?? PENTATONIC;
    const root = chord[0] ?? 50, upper = chord.slice(1).map(m => m + 12);
    switch (s.genre) {
      case 'lofi': {
        const swing = B * 0.6; // the off-beat eighth, late
        upper.forEach((m, i) => this.keys(s, t + i * 0.012, m, 0.55, B * 1.4));
        upper.forEach((m, i) => this.keys(s, t + B * 1.5 + swing - B * 0.5 + i * 0.01, m, 0.38, B * 1.1));
        if (n % 2 === 1) [2.5, 3, 3.5].forEach(b => { if (Math.random() < 0.8) this.keys(s, t + b * B, pick(PENTATONIC) + 12, 0.32, B * 0.45); });
        this.bass(s, t, root - 12, B * 1.3);
        this.bass(s, t + B * 2.5, root - 12, B * 0.8);
        this.bass(s, t + B * 3.5, root - 5, B * 0.4);
        [0, 1.5, 2.75].forEach((b, i) => { if (i < 2 || Math.random() < 0.6) this.kick(s, t + b * B, 0.9, 0.7); });
        this.snare(s, t + B, 0.8);
        this.snare(s, t + B * 3, 0.8);
        for (let b = 0; b < 4; b++) {
          this.hat(s, t + b * B, 0.6);
          this.hat(s, t + b * B + swing, 0.35 + Math.random() * 0.15);
        }
        break;
      }
      case 'chillwave':
      case 'house': {
        chord.forEach(m => this.pad(s, t, m + 12, B * 4.2, 0.03, 1800));
        for (let b = 0; b < 4; b++) {
          this.kick(s, t + b * B, 0.7, 0.85);
          this.pumpAt(s, t + b * B, 0.35);
          for (let x = 0; x < 4; x++) this.shaker(s, t + b * B + (x * B) / 4, x % 2 ? 0.5 : 0.8);
          this.bass(s, t + b * B, root - 12, B * 0.4, 'sawtooth');
          this.bass(s, t + b * B + B / 2, root - 12, B * 0.35, 'sawtooth');
        }
        this.clap(s, t + B);
        this.clap(s, t + B * 3);
        const arp = [...chord.map(m => m + 12), ...chord.map(m => m + 24).reverse()];
        for (let x = 0; x < 16; x++) this.arp(s, t + (x * B) / 4, arp[x % arp.length] ?? 74, x % 4 === 0 ? 0.9 : 0.6);
        break;
      }
      case 'chillstep': {
        chord.forEach(m => this.pad(s, t, m + 12, B * 4.3, 0.035, 1100));
        this.sub(s, t, root - 24, B * 4);
        this.wobbleBass(s, t, root - 12, B);
        this.kick(s, t, 1, 1);
        if (Math.random() < 0.5) this.kick(s, t + B * 2.75, 0.6, 0.8);
        this.snare(s, t + B * 2, 1, true);
        for (let e = 0; e < 8; e++) this.hat(s, t + (e * B) / 2, e % 2 ? 0.25 : 0.4);
        this.bell(s, t + B * 1.5, (chord[1] ?? 62) + 24, 0.5);
        if (Math.random() < 0.6) this.bell(s, t + B * 3, (chord[2] ?? 66) + 24, 0.4);
        break;
      }
      case 'ambient': {
        chord.forEach(m => this.pad(s, t, m + 12, B * 4.6, 0.04, 900));
        if (n % 2 === 0 || Math.random() < 0.4) this.bell(s, t + B * (1 + Math.floor(Math.random() * 3)), pick(chord) + 24, 0.5);
        break;
      }
      case 'noise':
        break;
    }
  }

  // Instruments ------------------------------------------------------------------

  /** Electric piano: a sine brightened by a decaying FM partial and a short tine, on wobbling tape. */
  private keys(s: Session, t: number, midi: number, vel: number, dur: number, out: AudioNode = s.pump) {
    const f = hz(midi);
    const car = this.osc(s), mod = this.osc(s), tine = this.osc(s);
    const modGain = this.gain(0), tineGain = this.gain(0), amp = this.gain(0), lp = this.filter('lowpass', 2600);
    [car.frequency.value, mod.frequency.value, tine.frequency.value] = [f, f, f * 14];
    modGain.gain.setValueAtTime(f * 2, t);
    modGain.gain.exponentialRampToValueAtTime(f * 0.3, t + 0.6);
    tineGain.gain.setValueAtTime(f * 0.5, t);
    tineGain.gain.exponentialRampToValueAtTime(1, t + 0.08);
    mod.connect(modGain).connect(car.frequency);
    tine.connect(tineGain).connect(car.frequency);
    s.wobble.connect(car.detune);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.12 * vel, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.05 * vel, t + 1);
    amp.gain.setTargetAtTime(0, t + dur, 0.2);
    car.connect(lp).connect(amp);
    amp.connect(out);
    amp.connect(s.verb);
    [car, mod, tine].forEach(o => { o.start(t); o.stop(t + dur + 1.2); });
    car.onended = () => s.wobble.disconnect(car.detune);
  }

  private bass(s: Session, t: number, midi: number, dur: number, type: OscillatorType = 'triangle') {
    const o = this.osc(s), amp = this.gain(0), lp = this.filter('lowpass', type === 'sawtooth' ? 520 : 380);
    o.type = type;
    o.frequency.value = hz(midi);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(type === 'sawtooth' ? 0.14 : 0.3, t + 0.015);
    amp.gain.setTargetAtTime(0, t + dur, 0.06);
    o.connect(lp).connect(amp).connect(type === 'sawtooth' ? s.pump : s.bus);
    o.start(t);
    o.stop(t + dur + 0.5);
  }

  private sub(s: Session, t: number, midi: number, dur: number) {
    const o = this.osc(s), amp = this.gain(0);
    o.frequency.value = hz(midi);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.3, t + 0.08);
    amp.gain.setTargetAtTime(0, t + dur - 0.1, 0.1);
    o.connect(amp).connect(s.bus);
    o.start(t);
    o.stop(t + dur + 0.5);
  }

  /** A saw under a filter that opens and closes twice a beat. */
  private wobbleBass(s: Session, t: number, midi: number, beat: number) {
    const o = this.osc(s), lp = this.filter('lowpass', 200), amp = this.gain(0.07);
    o.type = 'sawtooth';
    o.frequency.value = hz(midi);
    lp.Q.value = 6;
    for (let h = 0; h < 8; h++) {
      const at = t + (h * beat) / 2;
      lp.frequency.setValueAtTime(180, at);
      lp.frequency.linearRampToValueAtTime(h % 4 === 3 ? 1400 : 760, at + beat / 4);
      lp.frequency.linearRampToValueAtTime(180, at + beat / 2);
    }
    amp.gain.setTargetAtTime(0, t + beat * 4 - 0.1, 0.05);
    o.connect(lp).connect(amp).connect(s.bus);
    o.start(t);
    o.stop(t + beat * 4 + 0.3);
  }

  private kick(s: Session, t: number, vel: number, punch: number) {
    const o = this.osc(s), amp = this.gain(0);
    o.frequency.setValueAtTime(70 + 80 * punch, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    amp.gain.setValueAtTime(0.7 * vel, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(amp).connect(s.drums);
    o.start(t);
    o.stop(t + 0.4);
    if (s.genre === 'lofi') this.pumpAt(s, t, 0.75);
  }

  /** Snare: a short tone for the body and noise for the wires; `big` adds a long room. */
  private snare(s: Session, t: number, vel: number, big = false) {
    const o = this.osc(s), amp = this.gain(0);
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    amp.gain.setValueAtTime(0.25 * vel, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(amp).connect(s.drums);
    o.start(t);
    o.stop(t + 0.15);
    this.noiseHit(s, t, 'bandpass', 2200, 0.8, 0.32 * vel, big ? 0.32 : 0.2, big ? s.verb : undefined);
  }

  private clap(s: Session, t: number) {
    [0, 0.012, 0.025].forEach(d => this.noiseHit(s, t + d, 'bandpass', 1500, 1.2, 0.18, 0.12, s.verb));
  }

  private hat(s: Session, t: number, vel: number) { this.noiseHit(s, t, 'highpass', 7800, 0.6, 0.07 * vel, 0.045); }
  private shaker(s: Session, t: number, vel: number) { this.noiseHit(s, t, 'highpass', 6000, 0.4, 0.035 * vel, 0.06); }

  private noiseHit(s: Session, t: number, type: BiquadFilterType, freq: number, q: number, level: number, decay: number, send?: AudioNode) {
    const src = this.source(s), f = this.filter(type, freq), amp = this.gain(0);
    src.buffer = this.getNoise();
    f.Q.value = q;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, t + decay);
    src.connect(f).connect(amp).connect(s.drums);
    if (send) amp.connect(send);
    src.start(t, Math.random() * 1.5);
    src.stop(t + decay + 0.05);
  }

  /** Two slightly detuned saws through a soft filter. */
  private pad(s: Session, t: number, midi: number, dur: number, level: number, cutoff: number) {
    const amp = this.gain(0), lp = this.filter('lowpass', cutoff);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + Math.min(1.6, dur * 0.3));
    amp.gain.setTargetAtTime(0, t + dur, 0.6);
    lp.connect(amp);
    amp.connect(s.pump);
    amp.connect(s.verb);
    [-8, 8].forEach(cents => {
      const o = this.osc(s);
      o.type = 'sawtooth';
      o.frequency.value = hz(midi);
      o.detune.value = cents;
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 3);
    });
  }

  /** One step of the Chillwave arpeggio: a bright, short square into the echo. */
  private arp(s: Session, t: number, midi: number, vel: number) {
    const o = this.osc(s), lp = this.filter('lowpass', 900), amp = this.gain(0);
    o.type = 'square';
    o.frequency.value = hz(midi);
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + 0.12);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.025 * vel, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(lp).connect(amp);
    amp.connect(s.pump);
    amp.connect(s.echo);
    o.start(t);
    o.stop(t + 0.2);
  }

  /** The sidechain pump: pads and keys duck on the beat and swell back. */
  private pumpAt(s: Session, t: number, depth: number) {
    const g = s.pump.gain;
    g.setValueAtTime(depth, t);
    g.linearRampToValueAtTime(1, t + beatOf(s.genre) * 0.6);
  }

  private bell(s: Session, t: number, midi: number, vel: number, out: AudioNode = s.bus) {
    const f = hz(midi), car = this.osc(s), mod = this.osc(s), modGain = this.gain(0), amp = this.gain(0);
    car.frequency.value = f;
    mod.frequency.value = f * 3.5;
    modGain.gain.setValueAtTime(f * 1.4, t);
    modGain.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.2);
    mod.connect(modGain).connect(car.frequency);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.06 * vel, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    car.connect(amp);
    amp.connect(out);
    amp.connect(s.verb);
    if (out === s.bus) amp.connect(s.echo);
    [car, mod].forEach(o => { o.start(t); o.stop(t + 2.7); });
  }

  private synthPluck(s: Session, t: number, midi: number, vel: number, out: AudioNode) {
    const o = this.osc(s), lp = this.filter('lowpass', 600), amp = this.gain(0);
    o.type = 'sawtooth';
    o.frequency.value = hz(midi);
    lp.Q.value = 4;
    lp.frequency.setValueAtTime(4500, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.35);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.12 * vel, t + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    o.connect(lp).connect(amp).connect(out);
    o.start(t);
    o.stop(t + 0.75);
  }

  /** A plucked string, Karplus–Strong: soft noise circulating in a delay line that loses a little brightness each pass. */
  private string(s: Session, t: number, midi: number, vel: number, out: AudioNode) {
    const src = this.source(s), amp = this.gain(0.6 * vel);
    src.buffer = this.stringBuffer(midi);
    src.connect(amp).connect(out);
    src.start(t);
  }

  private stringBuffer(midi: number) {
    const key = `string-${midi}`, cached = this.plucks.get(key);
    if (cached) return cached;
    const sr = this.ctx.sampleRate, n = Math.max(2, Math.round(sr / hz(midi)));
    const len = Math.round(sr * 2.6), buf = this.ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; d[i] = (r + prev) * 0.5; prev = r; }
    for (let i = n; i < len; i++) d[i] = 0.996 * 0.5 * ((d[i - n] ?? 0) + (d[i - n - 1] ?? 0));
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i] ?? 0));
    const fade = Math.round(sr * 0.3);
    for (let i = 0; i < len; i++) d[i] = ((d[i] ?? 0) / (peak || 1)) * 0.8 * (i > len - fade ? (len - i) / fade : 1);
    this.plucks.set(key, buf);
    return buf;
  }

  /** A looping noise bed: brown noise for Noise (rain), barely there under Ambient. */
  private setBed(s: Session, level: number) {
    if (!s.bed && level > 0) {
      const buf = this.made('bed', () => {
        const ctx = this.ctx, len = ctx.sampleRate * 8, b = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) {
          const d = b.getChannelData(c);
          let last = 0;
          for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
        }
        return b;
      });
      const src = this.source(s), lp = this.filter('lowpass', 1200), gain = this.gain(0);
      src.buffer = buf;
      src.loop = true;
      src.connect(lp).connect(gain).connect(s.bus);
      src.start();
      s.bed = { src, gain };
    }
    this.ramp(s.bed?.gain.gain, level, 0.8);
  }

  /** Vinyl: soft hiss with the odd click, under Lo-fi. */
  private setHiss(s: Session, level: number) {
    if (!s.hiss && level > 0) {
      const buf = this.made('hiss', () => {
        const ctx = this.ctx, len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.04 + (Math.random() < 0.0004 ? (Math.random() * 2 - 1) * 0.6 : 0);
        return b;
      });
      const src = this.source(s), lp = this.filter('lowpass', 5000), gain = this.gain(0);
      src.buffer = buf;
      src.loop = true;
      src.connect(lp).connect(gain).connect(s.bus);
      src.start();
      s.hiss = { src, gain };
    }
    this.ramp(s.hiss?.gain.gain, level, 0.5);
  }

  // Helpers --------------------------------------------------------------------

  /** A buffer made on first use and kept. */
  private made(key: string, make: () => AudioBuffer) {
    const kept = this.beds.get(key);
    if (kept) return kept;
    const buf = make();
    this.beds.set(key, buf);
    return buf;
  }

  private gain(value: number, to?: AudioNode) {
    const g = this.ctx.createGain();
    g.gain.value = value;
    if (to) g.connect(to);
    return g;
  }

  private filter(type: BiquadFilterType, frequency: number) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    return f;
  }

  private ramp(param: AudioParam | undefined, value: number, seconds: number, at = this.ctx.currentTime) {
    if (!param) return;
    param.cancelScheduledValues(at);
    param.setValueAtTime(param.value, at);
    param.setTargetAtTime(value, at, seconds / 3);
  }

  private whiteNoise(seconds: number) {
    const len = Math.round(this.ctx.sampleRate * seconds), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** A room: stereo noise that dies away exponentially, darker as it goes. */
  private impulse(seconds: number) {
    const sr = this.ctx.sampleRate, len = Math.round(sr * seconds), buf = this.ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = 0.2 + 0.75 * (i / len);
        lp = lp * k + (Math.random() * 2 - 1) * (1 - k);
        d[i] = lp * Math.pow(1 - i / len, 2.6);
      }
    }
    return buf;
  }
}

/** Soft saturation curve for synthesized drums, computed once on first use. */
let gritData: Float32Array<ArrayBuffer> | null = null;
function gritCurve() {
  return (gritData ??= Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i / 1023) * 2 - 1) * 1.6)));
}

/** A track's URL, starting `from` seconds in. */
const source = (track: RecordedTrack, from: number) => (from > 0 ? `${track.src}#t=${from.toFixed(2)}` : track.src);

/** A tenth of a second of silence as a WAV, for readying an audio element during a click. */
let silent = '';
function silence() {
  if (silent) return silent;
  const samples = 800, bytes = new Uint8Array(44 + samples), view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); // the format chunk's size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, 8000, true); // samples a second
  view.setUint32(28, 8000, true); // bytes a second
  view.setUint16(32, 1, true); // bytes a sample
  view.setUint16(34, 8, true); // bits a sample
  text(36, 'data');
  view.setUint32(40, samples, true);
  bytes.fill(128, 44); // 8-bit silence sits in the middle
  silent = `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
  return silent;
}

/**
 * The music: the lifecycle, with the headline's plucks, the light's meter, and the
 * player's side: recorded tracks, what's playing and skip.
 */
export class Music extends MusicLifecycle<Genre, Session, Synth> {
  private library: Library = {};
  private heard: NowPlaying | null = null;
  private readonly trackListeners = new Set<() => void>();
  /** An audio element fetching the first track's start, made by warm() before the first click. */
  private warmed: HTMLAudioElement | null = null;

  /**
   * Starts fetching the start of the track Music plays first, on a hover, focus or
   * press of its button, so the first click waits less for sound. The element that
   * fetches is the one that plays: the sound takes it over when the click makes it
   * (Synth.adopt), since a browser's media pipeline may not reuse a separate fetch.
   * Only before the first play, and not with Save-Data on.
   */
  warm() {
    if (this.audio || this.warmed || typeof Audio === 'undefined') return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const track = this.library[this.chosen]?.[0];
    if (!track) return;
    const el = new Audio();
    el.preload = 'metadata';
    el.src = source(track, track.start ?? 0);
    this.warmed = el;
  }

  /** A pluck from the headline (Synth.pluck). Silent unless Music is on. */
  pluck(line: number, strength: number, x: number) {
    const s = this.current;
    if (s) this.audio?.pluck(s, line, strength, x);
  }

  /** Low, middle and high energy, 0–1, for the Music control's light; silence before the first play. */
  levels(): [number, number, number] {
    return this.audio?.levels() ?? [0, 0, 0];
  }

  /** The spectrum now, into `bins` (1,024 bytes), for the music's visual. Returns each bin's width in Hz, or 0 before the first play. */
  spectrum(bins: Uint8Array<ArrayBuffer>) {
    return this.audio?.spectrum(bins) ?? 0;
  }

  /** Recorded tracks by genre. A genre in it plays them instead of its synth, from its next session. */
  setLibrary(library: Library) {
    this.library = library;
    if (this.audio) this.audio.library = library;
  }

  /** Whether the chosen genre plays recorded tracks. Those keep playing in a hidden tab; the synth can't. */
  get recorded() {
    return (this.library[this.chosen]?.length ?? 0) > 0;
  }

  /** Moves `step` recorded tracks on, or back when negative. */
  skip(step = 1) {
    const s = this.current;
    if (s) this.audio?.skip(s, step);
  }

  /** Where the playing track is, with its mix points; null while off or synthesizing. */
  position() {
    const s = this.current;
    return s ? this.audio?.position(s) ?? null : null;
  }

  /** Jumps the playing track to `time` seconds. */
  seek(time: number) {
    const s = this.current;
    if (s) this.audio?.seek(s, time);
  }

  /** The recorded track playing, or the last one played; null before any has. */
  get nowPlaying() {
    return this.heard;
  }

  /** Hears the track change (for useSyncExternalStore). Returns the unsubscribe. */
  readonly subscribeNowPlaying = (listener: () => void) => {
    this.trackListeners.add(listener);
    return () => { this.trackListeners.delete(listener); };
  };

  protected made(audio: Synth) {
    audio.library = this.library;
    if (this.warmed) audio.adopt(this.warmed);
    this.warmed = null;
    audio.onGiveUp = () => this.stop();
    audio.onTrack = playing => {
      this.heard = playing;
      this.trackListeners.forEach(listener => listener());
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
        // Visitors hear channels, not songs, so the system's controls name the channel.
        navigator.mediaSession.metadata = new MediaMetadata({ title: GENRE_NAMES[playing.genre], artist: 'pj.pentz' });
      }
    };
    // The keyboard's media keys and the system's now-playing controls.
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    session.setActionHandler('play', () => this.click(true));
    session.setActionHandler('pause', () => this.click(false));
    session.setActionHandler('nexttrack', () => this.skip());
    this.subscribe(() => { session.playbackState = this.on ? 'playing' : 'paused'; });
  }
}

const pageTimers: Timers = {
  setTimeout: (run, ms) => window.setTimeout(run, ms),
  setInterval: (run, ms) => window.setInterval(run, ms),
  clearInterval: id => window.clearInterval(id),
};

/** The one music engine. Its audio is made on the first click on Music, as autoplay rules require. */
export const music = new Music(() => new Synth(), pageTimers, 'lofi');

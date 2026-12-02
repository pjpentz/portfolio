import { music } from './music.ts';

/**
 * What the music is doing right now, for what moves with it (the Music button's sun,
 * MusicSun, and the palms behind the home hero, HeroPalms): how full each part of the
 * spectrum is, where the beats land, and now and then an interlude.
 *
 * The control's first light eased three wide bands over a second, so it swelled with
 * a song and never met a beat (Patrick, November 10, 2026: it "doesn't do a great job
 * going with the music"). This reads the engine's finer spectrum every frame. Each
 * band is measured against its own recent floor and peak, so a quiet part of the
 * spectrum still moves, and rises in a few hundredths of a second and falls in under
 * two tenths. A beat is a sudden rise in the lows, well above their recent rises.
 *
 * One reading a frame, shared by every canvas that asks.
 */
export type Analysis = {
  /** Sixteen bands, low to high, each 0 to 1 against its own recent range. */
  bands: Float32Array;
  /** The lows, the middle and the highs, 0 to 1. */
  bass: number;
  mid: number;
  high: number;
  /** 1 the frame a beat lands, falling away over about a quarter of a second. */
  beat: number;
  /** When the last three beats landed, newest first, in seconds on the page's clock. */
  beats: [number, number, number];
  /** Beats heard so far. */
  count: number;
  /**
   * The interlude, shared so the sun and the palms answer it together: which (1, 2 or
   * 3, in turn), and when it began (performance.now()). The sun's moment and the palms'
   * gust and rings follow it. Every so often, on a beat, the next begins; never two
   * close together.
   */
  interlude: { kind: number; since: number };
};

const BANDS = 16;
/** Hz: the lowest band starts here, the highest ends there. */
const LOW = 45, TOP = 11000;
/** Seconds: a band rising, and falling. */
const ATTACK = 0.03, RELEASE = 0.17;
/** Seconds: a beat's envelope falling away, and the least time between two beats. */
const BEAT_FALL = 0.25, BEAT_GAP = 0.2;

const bins = new Uint8Array(new ArrayBuffer(1024));
const floors = new Float32Array(BANDS), peaks = new Float32Array(BANDS).fill(0.3);
const state: Analysis = { bands: new Float32Array(BANDS), bass: 0, mid: 0, high: 0, beat: 0, beats: [-99, -99, -99], count: 0, interlude: { kind: 0, since: -1e9 } };
let interludes = 0, nextAt = 6;
let read = -1, lows = 0, rise = 0;

/**
 * How far into its interlude the music is at `now`, 0 to 1, for the sun's moment and
 * the palms' gust and rings alike: in over most of a second, held for two, out over
 * a second, so each grows out of the music and settles back.
 */
export function interludeWeight(now: number, interlude: Analysis['interlude']) {
  const since = (now - interlude.since) / 1000;
  const smooth = (x: number) => x * x * (3 - 2 * x);
  return since < 0.8 ? smooth(since / 0.8) : since < 2.8 ? 1 : since < 3.9 ? 1 - smooth((since - 2.8) / 1.1) : 0;
}

/** The reading for the frame at `now` (performance.now()). Silence before the first play. */
export function analyse(now: number): Analysis {
  if (now === read) return state;
  const dt = read < 0 ? 0.016 : Math.min(0.1, Math.max(0.001, (now - read) / 1000));
  read = now;
  const width = music.spectrum(bins);
  if (!width) {
    state.bands.fill(0);
    state.bass = state.mid = state.high = state.beat = 0;
    return state;
  }
  const mean = (fromHz: number, toHz: number) => {
    const from = Math.max(1, Math.floor(fromHz / width)), to = Math.min(bins.length, Math.max(from + 1, Math.ceil(toHz / width)));
    let sum = 0;
    for (let i = from; i < to; i++) sum += bins[i] ?? 0;
    return sum / (to - from) / 255;
  };
  for (let i = 0; i < BANDS; i++) {
    const value = mean(LOW * (TOP / LOW) ** (i / BANDS), LOW * (TOP / LOW) ** ((i + 1) / BANDS));
    // The floor follows the band's average over a few seconds; the peak falls slowly.
    const floor = (floors[i] = (floors[i] ?? 0) + (value - (floors[i] ?? 0)) * (1 - Math.exp(-dt / 3)));
    const peak = (peaks[i] = Math.max(value, (peaks[i] ?? 0) - dt * 0.04, floor + 0.08));
    const base = floor * 0.8;
    const level = Math.min(1, Math.max(0, (value - base) / (peak - base)));
    const before = state.bands[i] ?? 0;
    state.bands[i] = before + (level - before) * (1 - Math.exp(-dt / (level > before ? ATTACK : RELEASE)));
  }
  const part = (from: number, to: number) => {
    let sum = 0;
    for (let i = from; i < to; i++) sum += state.bands[i] ?? 0;
    return sum / (to - from);
  };
  state.bass = part(0, 4);
  state.mid = part(4, 10);
  state.high = part(10, 16);

  // A beat: the lows (a kick's body, 45 to 160 Hz) jump well past their usual rise.
  const low = mean(45, 160), jump = Math.max(0, low - lows);
  lows = low;
  const time = now / 1000;
  if (jump > rise * 2.4 + 0.02 && time - state.beats[0] > BEAT_GAP) {
    state.beats = [time, state.beats[0], state.beats[1]];
    state.beat = 1;
    state.count++;
    if (state.count >= nextAt) {
      const kind = 1 + (interludes % 3);
      state.interlude = { kind, since: now };
      interludes++;
      nextAt = state.count + 10 + (state.count % 3) * 3;
    }
  } else {
    state.beat *= Math.exp(-dt / BEAT_FALL);
  }
  rise += (jump - rise) * (1 - Math.exp(-dt / 1.5));
  return state;
}

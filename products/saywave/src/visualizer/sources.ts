import { SILENT_VOICE_FEATURES, type VoiceFeatures } from '../vendor/common/voiceFeatures.ts';
import { drawCompactVisualizer, SLOT_COUNT } from '../vendor/renderer/components/functional/visualizer/compactVisualizerCore.ts';
import { getCompactLoader, getLoader, lastAudiblePhase, type CompactLoaderSnap, type LoaderEnv, type LoaderRuntimeState } from '../vendor/renderer/components/functional/visualizer/loaderCore.ts';
import { getTransition, TRANSITION_DURATION } from '../vendor/renderer/components/functional/visualizer/transitionCore.ts';
import {
  CYCLE_RATE,
  CYCLE_START_PHASE,
  DemoVoice,
  getPaletteVariant,
  getStyle,
  SLOW_TAPE_RATE,
  TAPE_SPEED,
  TAPE_STEP,
  TapeHistory,
  THEME_TOKENS,
  timeCyclePhase,
  type DrawEnv,
  type StyleRuntimeState,
  type ThemeName,
  type VisualizerPaletteId,
  type VisualizerStyleId,
} from '../vendor/renderer/components/functional/visualizer/visualizerCore.ts';
import type { VisualizerHandoff } from '../vendor/renderer/components/functional/visualizer/visualizerHandoff.ts';
import { FPS, FRAME, frameOf, nullContext, Replay, SeededRandom } from './replay.ts';
import type { VoiceTrack } from '../voice.ts';

export type Presentation = 'tape' | 'compact';

/** What a paint needs besides the frame: where to draw and in which colors. */
export type PaintTarget = {
  ctx: CanvasRenderingContext2D;
  /** Offscreen layer for the compact/tape crossfade, made on first use. */
  layer: () => CanvasRenderingContext2D | null;
  paletteId: VisualizerPaletteId;
  theme: ThemeName;
};

/** Every visualizer the demos draw. Each one paints its frame at a scene time. */
export interface VisualizerSource {
  readonly width: number;
  readonly height: number;
  paint(target: PaintTarget, t: number): void;
  /** Changes whenever the frame at t would draw differently, so a canvas can skip identical repaints. */
  revision(t: number): number;
}

/** The live canvas's CSS size inside the pill. */
export const LIVE_CANVAS = { width: 182, height: 48 } as const;
/** An Appearance card's preview canvas: the 156px card minus its 12px padding, 32 tall. */
export const PREVIEW_CANVAS = { width: 132, height: 32 } as const;

// TapeHistory keeps its samples private. A checkpoint needs its own copy, with
// the random source rebound to the copy's generator.
type TapeInternals = { samples: unknown[]; random: () => number };
function cloneHistory(history: TapeHistory, random: SeededRandom): TapeHistory {
  const copy = Object.assign(Object.create(TapeHistory.prototype) as TapeHistory, history);
  const internals = copy as unknown as TapeInternals;
  internals.samples = (history as unknown as TapeInternals).samples.slice();
  internals.random = random.next;
  return copy;
}
const cloneDemoVoice = (demo: DemoVoice) => Object.assign(Object.create(DemoVoice.prototype) as DemoVoice, demo);

/** A canvas's recording state: VisualizerCanvas's locals, gathered so a replay can copy them. */
type TapeState = {
  time: number;
  random: SeededRandom;
  history: TapeHistory;
  slowHistory: TapeHistory;
  runtime: StyleRuntimeState;
  compactMix: number;
  lastVoice: VoiceFeatures;
};

function cloneTape<S extends TapeState>(state: S): S {
  const random = state.random.clone();
  return {
    ...state,
    random,
    history: cloneHistory(state.history, random),
    slowHistory: cloneHistory(state.slowHistory, random),
    runtime: structuredClone(state.runtime),
  };
}

function newTape(seed: string, presentation: Presentation): TapeState {
  const random = new SeededRandom(seed);
  return {
    time: 0,
    random,
    history: new TapeHistory(random.next),
    slowHistory: new TapeHistory(random.next),
    runtime: {},
    compactMix: presentation === 'compact' ? 1 : 0,
    lastVoice: { ...SILENT_VOICE_FEATURES },
  };
}

/** VisualizerCanvas's drawFrame, minus the clock and the canvas lookup. */
function drawFrame(
  state: TapeState,
  styleId: VisualizerStyleId,
  dt: number,
  voice: VoiceFeatures,
  presentation: Presentation,
  preview: boolean,
  paint: PaintTarget | null,
  size: { width: number; height: number },
) {
  const historyRate = getStyle(styleId).historyRate ?? SLOW_TAPE_RATE;
  state.time += dt;
  state.lastVoice = voice;
  state.history.advance(voice, dt, state.time);
  state.slowHistory.advance(voice, dt * historyRate, state.time);
  const compactTarget = presentation === 'compact' ? 1 : 0;
  const followSeconds = compactTarget > state.compactMix ? 0.075 : 0.095;
  state.compactMix += (compactTarget - state.compactMix) * (1 - Math.exp(-Math.max(0, dt) / followSeconds));
  if (Math.abs(compactTarget - state.compactMix) < 0.002) state.compactMix = compactTarget;
  render(state, styleId, dt, voice, preview, paint, size);
}

function render(
  state: TapeState,
  styleId: VisualizerStyleId,
  dt: number,
  voice: VoiceFeatures,
  preview: boolean,
  paint: PaintTarget | null,
  { width: w, height: h }: { width: number; height: number },
) {
  if (w < 40) return;
  const ctx = paint?.ctx ?? nullContext;
  ctx.clearRect(0, 0, w, h);
  const visualizerStyle = getStyle(styleId);
  const theme = paint?.theme ?? 'light';
  const env: DrawEnv = {
    history: visualizerStyle.tapeRate === 1 ? state.history : state.slowHistory,
    voice,
    time: state.time,
    dt,
    tapeSpeed: TAPE_SPEED * visualizerStyle.tapeRate,
    isPreview: preview,
    random: state.random.next,
    palette: getPaletteVariant(paint?.paletteId ?? 'infrared', theme),
    theme: THEME_TOKENS[theme],
    reducedMotion: false,
  };
  if (state.compactMix <= 0.001) {
    visualizerStyle.draw(ctx, w, h, env, state.runtime);
    return;
  }
  const layerCtx = paint ? paint.layer() : nullContext;
  layerCtx?.clearRect(0, 0, w, h);
  if (layerCtx) visualizerStyle.draw(layerCtx, w, h, env, state.runtime);
  if (state.compactMix < 0.999 && layerCtx) {
    ctx.save();
    ctx.globalAlpha = 1 - state.compactMix;
    ctx.drawImage(layerCtx.canvas, 0, 0, w, h);
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = state.compactMix;
  drawCompactVisualizer(ctx, w, h, env, state.runtime, styleId);
  ctx.restore();
}

/** Repaints a state without touching the cache: a copy of the parts a draw may write. */
function paintTape(state: TapeState, styleId: VisualizerStyleId, voice: VoiceFeatures, preview: boolean, paint: PaintTarget, size: { width: number; height: number }) {
  const scratch: TapeState = { ...state, random: state.random.clone(), runtime: structuredClone(state.runtime) };
  render(scratch, styleId, 0, voice, preview, paint, size);
}

/**
 * One live recording canvas, from the moment it mounts until it unmounts. In the
 * product a new one starts whenever the style changes, so a take that switches
 * style is two of these.
 */
export class LiveVisualizer implements VisualizerSource {
  readonly width = LIVE_CANVAS.width;
  readonly height = LIVE_CANVAS.height;
  /** First frame on the global 60 fps grid. */
  readonly startFrame: number;
  private readonly replay: Replay<TapeState>;

  constructor(
    readonly options: {
      styleId: VisualizerStyleId;
      /** Scene time the canvas mounts. */
      start: number;
      voice: VoiceTrack;
      /** The pill's layout at a scene time: compact while collapsed. */
      presentation: (t: number) => Presentation;
      /** Saywave records with Math.random; the demo seeds it. */
      seed: string;
    },
  ) {
    this.startFrame = frameOf(options.start);
    const initial = options.presentation(options.start);
    this.replay = new Replay<TapeState>({
      init: () => newTape(options.seed, initial),
      clone: cloneTape,
      step: (state, frame) => {
        const global = this.startFrame + frame;
        drawFrame(state, options.styleId, FRAME, options.voice.at(global), options.presentation(global / FPS), false, null, this);
      },
    });
  }

  /** Frames drawn by scene time t; 0 before the first animation frame. */
  frameAt(t: number) {
    return Math.max(0, Math.floor(t * FPS + 1e-6) - this.startFrame);
  }

  paint(target: PaintTarget, t: number) {
    const state = this.replay.at(this.frameAt(t));
    paintTape(state, this.options.styleId, state.lastVoice, false, target, this);
  }

  revision(t: number) {
    return this.frameAt(t);
  }

  /**
   * The snapshot VisualizerCanvas leaves when it unmounts, here at the last frame
   * drawn before scene time t. ProcessingLoader morphs out of it.
   */
  handoffAt(t: number): VisualizerHandoff {
    const state = cloneTape(this.replay.at(this.frameAt(t)));
    const style = getStyle(this.options.styleId);
    return {
      styleId: this.options.styleId,
      history: style.tapeRate === 1 ? state.history : state.slowHistory,
      runtime: state.runtime,
      time: state.time,
      voice: state.lastVoice,
      w: this.width,
      h: this.height,
      compactMix: state.compactMix,
      capturedAt: 0,
    };
  }
}

type PreviewState = TapeState & { demo: DemoVoice; previewSpeed: number; running: boolean; hovered: boolean; draws: number };

/**
 * An Appearance card's preview: the product's canned DemoVoice loop, prefilled,
 * animating while its card is hovered and coasting to a stop after.
 */
export class PreviewVisualizer implements VisualizerSource {
  readonly width = PREVIEW_CANVAS.width;
  readonly height = PREVIEW_CANVAS.height;
  readonly startFrame: number;
  private readonly replay: Replay<PreviewState>;

  constructor(
    readonly options: {
      styleId: VisualizerStyleId;
      /** Scene time the Appearance menu mounts the card. */
      mount: number;
      /** Whether the card is hovered (animatePreview) at a scene time. */
      animate: (t: number) => boolean;
      presentation: Presentation;
    },
  ) {
    const { styleId, presentation, animate } = options;
    this.startFrame = frameOf(options.mount);
    const historyRate = getStyle(styleId).historyRate ?? SLOW_TAPE_RATE;
    // startAnimation's skip ahead to the loop's loud opening, advancing the tape with it.
    const skipToBurst = (state: PreviewState) => {
      const gap = state.demo.secondsUntilNextBurst(presentation === 'compact' ? 1 : 2.4);
      for (let skipped = 0; skipped < gap; skipped += TAPE_STEP) {
        state.time += TAPE_STEP;
        const voice = state.demo.advance(TAPE_STEP);
        state.history.advance(voice, TAPE_STEP, state.time);
        state.slowHistory.advance(voice, TAPE_STEP * historyRate, state.time);
      }
    };
    this.replay = new Replay<PreviewState>({
      init: () => {
        // The product seeds a preview's random source with its style id.
        const state: PreviewState = { ...newTape(styleId, presentation), demo: new DemoVoice(), previewSpeed: 1, running: false, hovered: false, draws: 0 };
        for (let i = 0; i < PREVIEW_PREFILL_STEPS; i++) {
          state.time += TAPE_STEP;
          const voice = state.demo.advance(TAPE_STEP);
          state.history.advance(voice, TAPE_STEP, state.time);
          state.slowHistory.advance(voice, TAPE_STEP * historyRate, state.time);
        }
        if (animate(this.startFrame / FPS)) {
          state.hovered = true;
          skipToBurst(state);
          state.running = true;
        }
        return state;
      },
      clone: state => ({ ...cloneTape(state), demo: cloneDemoVoice(state.demo) }),
      step: (state, frame) => {
        const hovered = animate((this.startFrame + frame) / FPS);
        if (hovered && !state.hovered) {
          skipToBurst(state);
          state.running = true;
        }
        state.hovered = hovered;
        if (!state.running) return;
        // The rAF loop: hover-on ramps the playback speed up quickly, hover-off
        // lets it coast down and stop, keeping its last frame.
        const target = hovered ? 1 : 0;
        const rate = target > state.previewSpeed ? 9 : 3.4;
        state.previewSpeed += (target - state.previewSpeed) * Math.min(1, FRAME * rate);
        if (target === 0 && state.previewSpeed < 0.02) {
          state.previewSpeed = 0;
          state.running = false;
          return;
        }
        drawFrame(state, styleId, FRAME * state.previewSpeed, state.demo.advance(FRAME * state.previewSpeed), presentation, true, null, this);
        state.draws++;
      },
    });
  }

  private frameAt(t: number) {
    return Math.max(0, Math.floor(t * FPS + 1e-6) - this.startFrame);
  }

  /** A paused preview keeps its last frame, so only drawn frames count. */
  revision(t: number) {
    return this.replay.at(this.frameAt(t)).draws;
  }

  paint(target: PaintTarget, t: number) {
    const state = this.replay.at(this.frameAt(t));
    // A paused preview repaints with drawFrame(0): the voice the demo loop reports at dt 0.
    const voice = cloneDemoVoice(state.demo).advance(0);
    paintTape(state, this.options.styleId, voice, true, target, this);
  }
}

/** Ends 1.35 s into the demo loop, where speech is active (VisualizerCanvas.tsx). */
const PREVIEW_PREFILL_STEPS = 1245;

// ProcessingLoader holds the take's closing hue, then eases the palette drift back in.
const COLOR_HOLD = 7;
const COLOR_RAMP = 3.5;

type LoaderMode = 'compact' | 'transition' | 'loader';
type LoaderState = {
  time: number;
  morphElapsed: number;
  runtime: LoaderRuntimeState;
  /** The handoff's runtime. The morphs write to it, as they do to the product's snapshot. */
  snapRuntime: StyleRuntimeState;
  /** The last draw call, so a paint can repeat it. */
  last: { mode: LoaderMode; progress: number; time: number; colorTime: number } | null;
};

/**
 * ProcessingLoader: the style's loader, opening with the morph out of the live
 * canvas's final frame.
 */
export class LoaderVisualizer implements VisualizerSource {
  readonly width = LIVE_CANVAS.width;
  readonly height = LIVE_CANVAS.height;
  readonly startFrame: number;
  private readonly replay: Replay<LoaderState>;
  private handoffCache: VisualizerHandoff | null = null;

  constructor(
    readonly options: {
      styleId: VisualizerStyleId;
      /** Scene time the recording stops and the loader mounts. */
      start: number;
      /** The live canvas it replaces. */
      from: LiveVisualizer;
      presentation: Presentation;
    },
  ) {
    const { presentation } = options;
    this.startFrame = frameOf(options.start);
    this.replay = new Replay<LoaderState>({
      init: () => {
        const handoff = this.handoff();
        return { time: handoff.time, morphElapsed: 0, runtime: {}, snapRuntime: structuredClone(handoff.runtime), last: null };
      },
      clone: state => ({ ...state, runtime: structuredClone(state.runtime), snapRuntime: structuredClone(state.snapRuntime) }),
      step: state => {
        const handoff = this.handoff();
        state.time += FRAME;
        const colorTime = this.colorTime(state.time);
        let mode: LoaderMode;
        let progress = 1;
        if (presentation === 'compact') {
          mode = 'compact';
          progress = Math.min(1, state.morphElapsed / TRANSITION_DURATION);
          if (state.morphElapsed <= TRANSITION_DURATION) state.morphElapsed += FRAME;
        } else if (state.morphElapsed <= TRANSITION_DURATION) {
          // Progress is read before advancing, so the first frame is the tape's last.
          mode = 'transition';
          progress = Math.min(1, state.morphElapsed / TRANSITION_DURATION);
          state.morphElapsed += FRAME;
        } else {
          mode = 'loader';
        }
        state.last = { mode, progress, time: state.time, colorTime };
        this.draw(state, handoff, null);
      },
    });
  }

  private handoff(): VisualizerHandoff {
    this.handoffCache ??= this.options.from.handoffAt(this.startFrame / FPS);
    return this.handoffCache;
  }

  /** The hue hold: the palette stays on the take's last audible moment, then drifts again. */
  private colorTime(time: number) {
    const handoff = this.handoff();
    const anchor = (lastAudiblePhase(handoff.history, handoff.time) - CYCLE_START_PHASE) / CYCLE_RATE;
    const elapsed = time - handoff.time;
    const held =
      elapsed < COLOR_HOLD ? 0
      : elapsed - COLOR_HOLD < COLOR_RAMP ? Math.pow(elapsed - COLOR_HOLD, 2) / (2 * COLOR_RAMP)
      : elapsed - COLOR_HOLD - COLOR_RAMP / 2;
    return anchor + held;
  }

  private draw(state: LoaderState, handoff: VisualizerHandoff, paint: PaintTarget | null) {
    const last = state.last;
    if (!last) return;
    const { styleId } = this.options;
    const ctx = paint?.ctx ?? nullContext;
    const w = this.width;
    const h = this.height;
    const theme = paint?.theme ?? 'light';
    ctx.clearRect(0, 0, w, h);
    const env: LoaderEnv = {
      time: last.time,
      colorTime: last.colorTime,
      dt: FRAME,
      palette: getPaletteVariant(paint?.paletteId ?? 'infrared', theme),
      theme: THEME_TOKENS[theme],
      reducedMotion: false,
    };
    if (last.mode === 'compact') {
      const snap: CompactLoaderSnap = {
        frozenLevels: handoff.runtime.compactLevels?.slice() ?? Array.from({ length: SLOT_COUNT }, () => 0),
        stopPhase: timeCyclePhase(handoff.time),
        runtime: state.snapRuntime,
      };
      getCompactLoader(styleId)(ctx, w, h, env, state.runtime, snap, last.progress);
    } else if (last.mode === 'transition') {
      getTransition(styleId)(ctx, w, h, env, state.runtime, { ...handoff, runtime: state.snapRuntime }, last.progress);
    } else {
      getLoader(styleId)(ctx, w, h, env, state.runtime);
    }
  }

  /**
   * Frame 0 would be the blank canvas before the loader's first animation
   * frame. The demo shows frame 1, the tape's last frame, instead.
   */
  private frameAt(t: number) {
    return Math.max(1, Math.floor(t * FPS + 1e-6) - this.startFrame);
  }

  revision(t: number) {
    return this.frameAt(t);
  }

  paint(target: PaintTarget, t: number) {
    const state = this.replay.at(this.frameAt(t));
    const scratch: LoaderState = { ...state, runtime: structuredClone(state.runtime), snapRuntime: structuredClone(state.snapRuntime) };
    this.draw(scratch, this.handoff(), target);
  }
}

type IntroState = PreviewState;

/**
 * Onboarding's IntroVisualizer band: the Classic tape in preview mode, never
 * paused, with VisualizerCanvas's `speed` set to a fraction of the dictation
 * pace so it drifts. It's PreviewVisualizer without the hover: the canned
 * DemoVoice loop, prefilled, running from the moment it mounts.
 */
export class IntroTapeVisualizer implements VisualizerSource {
  readonly startFrame: number;
  private readonly replay: Replay<IntroState>;

  constructor(
    readonly options: {
      styleId: VisualizerStyleId;
      /** The band's CSS size in the window. */
      width: number;
      height: number;
      /** Scene time the band mounts. May be negative: the tape then has already run. */
      mount: number;
      /** VisualizerCanvas's `speed` prop. */
      speed: number;
    },
  ) {
    const { styleId, speed } = options;
    this.startFrame = frameOf(options.mount);
    const historyRate = getStyle(styleId).historyRate ?? SLOW_TAPE_RATE;
    this.replay = new Replay<IntroState>({
      init: () => {
        const state: IntroState = { ...newTape(styleId, 'tape'), demo: new DemoVoice(), previewSpeed: 1, running: true, hovered: true, draws: 0 };
        for (let i = 0; i < PREVIEW_PREFILL_STEPS; i++) {
          state.time += TAPE_STEP;
          const voice = state.demo.advance(TAPE_STEP);
          state.history.advance(voice, TAPE_STEP, state.time);
          state.slowHistory.advance(voice, TAPE_STEP * historyRate, state.time);
        }
        // startAnimation's skip to the loop's loud opening, for the expanded tape.
        const gap = state.demo.secondsUntilNextBurst(2.4);
        for (let skipped = 0; skipped < gap; skipped += TAPE_STEP) {
          state.time += TAPE_STEP;
          const voice = state.demo.advance(TAPE_STEP);
          state.history.advance(voice, TAPE_STEP, state.time);
          state.slowHistory.advance(voice, TAPE_STEP * historyRate, state.time);
        }
        return state;
      },
      clone: state => ({ ...cloneTape(state), demo: cloneDemoVoice(state.demo) }),
      step: state => {
        const dt = FRAME * speed;
        drawFrame(state, styleId, dt, state.demo.advance(dt), 'tape', true, null, this);
        state.draws++;
      },
    });
  }

  get width() {
    return this.options.width;
  }

  get height() {
    return this.options.height;
  }

  private frameAt(t: number) {
    return Math.max(0, Math.floor(t * FPS + 1e-6) - this.startFrame);
  }

  revision(t: number) {
    return this.frameAt(t);
  }

  paint(target: PaintTarget, t: number) {
    const state = this.replay.at(this.frameAt(t));
    // Before the first animation frame the canvas shows nothing; the demo shows the prefilled tape instead.
    const voice = state.draws > 0 ? state.lastVoice : cloneDemoVoice(state.demo).advance(0);
    paintTape(state, this.options.styleId, voice, true, target, this);
  }
}

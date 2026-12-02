/**
 * Replays the product's per-frame visualizer update so a canvas becomes a pure
 * function of time.
 *
 * In Saywave each canvas keeps state across frames: tape history, per-style
 * runtime (Pixel guests, compact meter levels), a palette clock and a random
 * source. A demo has to show any moment on demand, scrubbing backward as well as
 * forward, so the state at frame n is rebuilt by running the real update from
 * the canvas's first frame at a fixed 60 fps. Checkpoints every second keep a
 * seek short, and playback moves one frame at a time.
 *
 * Drawing is split from stepping. A step runs the real renderer against a canvas
 * that ignores every call, because the renderers update their state while they
 * draw. A paint then calls the same renderer with dt 0, the way the product's
 * own redraws and transitions do, which changes nothing and draws that frame.
 */

/** Frames per second of every replay. The product draws once per animation frame. */
export const FPS = 60;
export const FRAME = 1 / FPS;

/** The global frame index nearest to a scene time. Replays align to it, so they read the same voice frames. */
export const frameOf = (t: number) => Math.round(t * FPS);

/**
 * The product's createSeededRandom (VisualizerCanvas.tsx), with its state
 * exposed so a replay can copy it into a checkpoint.
 */
export class SeededRandom {
  state: number;
  constructor(seed: string | number) {
    if (typeof seed === 'number') {
      this.state = seed;
      return;
    }
    let state = 2166136261;
    for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619) >>> 0;
    this.state = state;
  }
  readonly next = (): number => {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
    return this.state / 4294967296;
  };
  clone() {
    return new SeededRandom(this.state);
  }
}

type Ops<S> = { init: () => S; clone: (state: S) => S; step: (state: S, frame: number) => void };

/** State after any number of steps, rebuilt from the nearest checkpoint. */
export class Replay<S> {
  private readonly checkpoints = new Map<number, S>();
  private head: { frame: number; state: S } | null = null;
  private readonly ops: Ops<S>;
  private readonly interval: number;

  /** Nothing runs until the first frame is asked for, so building a scene's replays is free. */
  constructor(ops: Ops<S>, interval = FPS) {
    this.ops = ops;
    this.interval = interval;
  }

  /** The state after `frame` steps. Shared with the cache: read it, don't change it. */
  at(frame: number): S {
    if (!this.head) {
      const state = this.ops.init();
      this.checkpoints.set(0, this.ops.clone(state));
      this.head = { frame: 0, state };
    }
    const target = Math.max(0, Math.floor(frame));
    if (target < this.head.frame) {
      const from = Math.floor(target / this.interval) * this.interval;
      const checkpoint = this.checkpoints.get(from) ?? this.checkpoints.get(0);
      if (checkpoint === undefined) throw new Error('Replay lost its first checkpoint');
      this.head = { frame: this.checkpoints.has(from) ? from : 0, state: this.ops.clone(checkpoint) };
    }
    while (this.head.frame < target) {
      this.head.frame++;
      this.ops.step(this.head.state, this.head.frame);
      if (this.head.frame % this.interval === 0 && !this.checkpoints.has(this.head.frame)) {
        this.checkpoints.set(this.head.frame, this.ops.clone(this.head.state));
      }
    }
    return this.head.state;
  }
}

/** A 2D context that accepts every call the renderers make and draws nothing. */
const gradient = { addColorStop() {} };
export const nullContext = {
  arc() {},
  beginPath() {},
  clearRect() {},
  createLinearGradient: () => gradient,
  drawImage() {},
  fill() {},
  fillRect() {},
  lineTo() {},
  moveTo() {},
  quadraticCurveTo() {},
  restore() {},
  roundRect() {},
  save() {},
  setTransform() {},
  stroke() {},
  fillStyle: '',
  strokeStyle: '',
  globalAlpha: 1,
  lineWidth: 1,
  lineCap: 'butt',
  lineJoin: 'miter',
} as unknown as CanvasRenderingContext2D;

import type { FakeClock } from './fake-clock.ts';

// Just enough of Web Audio for music.ts, on a fake clock: nodes remember what they
// connect to, parameters work out their automation at any time, and sources know
// when they start and stop. It makes no sound; tests read the graph instead. The
// audio clock freezes while suspended and starts again a moment after a resume.

type Event = { kind: 'set' | 'linear' | 'exp' | 'target'; t: number; v: number; tc: number };

export class FakeParam {
  private readonly ctx: FakeAudioContext;
  private initial: number;
  private events: Event[] = [];

  constructor(ctx: FakeAudioContext, initial: number) {
    this.ctx = ctx;
    this.initial = initial;
  }

  get value() { return this.at(this.ctx.currentTime); }
  set value(v: number) {
    if (this.events.length) this.setValueAtTime(v, this.ctx.currentTime);
    else this.initial = v;
  }

  setValueAtTime(v: number, t: number) { return this.add({ kind: 'set', t, v, tc: 0 }); }
  linearRampToValueAtTime(v: number, t: number) { return this.add({ kind: 'linear', t, v, tc: 0 }); }
  exponentialRampToValueAtTime(v: number, t: number) { return this.add({ kind: 'exp', t, v, tc: 0 }); }
  setTargetAtTime(v: number, t: number, tc: number) { return this.add({ kind: 'target', t, v, tc }); }
  cancelScheduledValues(t: number) {
    this.events = this.events.filter(e => e.t < t);
    return this;
  }

  /** The value at time `t`, from the automation as the Web Audio spec computes it. */
  at(t: number): number {
    let v = this.initial, from = 0;
    let target: { to: number; tc: number; t0: number; v0: number } | null = null;
    const curve = (x: number) => (target ? target.to + (target.v0 - target.to) * Math.exp(-(x - target.t0) / target.tc) : v);
    for (const e of this.events) {
      if (e.kind === 'linear' || e.kind === 'exp') {
        const v1 = curve(from);
        if (t < e.t) {
          const p = (t - from) / (e.t - from);
          if (e.kind === 'linear') return v1 + (e.v - v1) * p;
          return v1 * e.v > 0 ? v1 * (e.v / v1) ** p : v1;
        }
        v = e.v;
        from = e.t;
        target = null;
        continue;
      }
      if (e.t > t) break;
      if (e.kind === 'set') {
        v = e.v;
        target = null;
      } else {
        target = { to: e.v, tc: e.tc, t0: e.t, v0: curve(e.t) };
      }
      from = e.t;
    }
    return curve(t);
  }

  private add(e: Event) {
    // Events at the same time keep the order they were added in.
    const i = this.events.findIndex(other => other.t > e.t);
    this.events.splice(i === -1 ? this.events.length : i, 0, e);
    return this;
  }
}

type Target = FakeNode | FakeParam;

export class FakeNode {
  readonly ctx: FakeAudioContext;
  readonly kind: string;
  readonly outputs = new Set<Target>();

  constructor(ctx: FakeAudioContext, kind: string) {
    this.ctx = ctx;
    this.kind = kind;
  }

  connect<T extends Target>(to: T): T {
    this.outputs.add(to);
    return to;
  }

  disconnect(to?: Target) {
    if (to === undefined) this.outputs.clear();
    else if (!this.outputs.delete(to)) throw new Error('InvalidAccessError: not connected to that destination');
  }
}

class FakeGain extends FakeNode {
  readonly gain: FakeParam;
  constructor(ctx: FakeAudioContext) { super(ctx, 'gain'); this.gain = new FakeParam(ctx, 1); }
}

class FakeFilter extends FakeNode {
  type = 'lowpass';
  readonly frequency: FakeParam;
  readonly Q: FakeParam;
  constructor(ctx: FakeAudioContext) { super(ctx, 'filter'); this.frequency = new FakeParam(ctx, 350); this.Q = new FakeParam(ctx, 1); }
}

class FakeDelay extends FakeNode {
  readonly delayTime: FakeParam;
  constructor(ctx: FakeAudioContext) { super(ctx, 'delay'); this.delayTime = new FakeParam(ctx, 0); }
}

class FakePanner extends FakeNode {
  readonly pan: FakeParam;
  constructor(ctx: FakeAudioContext) { super(ctx, 'panner'); this.pan = new FakeParam(ctx, 0); }
}

class FakeCompressor extends FakeNode {
  readonly threshold: FakeParam;
  readonly ratio: FakeParam;
  readonly attack: FakeParam;
  readonly release: FakeParam;
  readonly knee: FakeParam;
  constructor(ctx: FakeAudioContext) {
    super(ctx, 'compressor');
    this.knee = new FakeParam(ctx, 30);
    this.threshold = new FakeParam(ctx, -24);
    this.ratio = new FakeParam(ctx, 12);
    this.attack = new FakeParam(ctx, 0.003);
    this.release = new FakeParam(ctx, 0.25);
  }
}

class FakeAnalyser extends FakeNode {
  fftSize = 2048;
  smoothingTimeConstant = 0.8;
  minDecibels = -100;
  maxDecibels = -30;
  reads = 0;
  constructor(ctx: FakeAudioContext) { super(ctx, 'analyser'); }
  get frequencyBinCount() { return this.fftSize / 2; }
  getByteFrequencyData(bins: Uint8Array) { this.reads++; bins.fill(0); }
}

export class FakeBuffer {
  readonly numberOfChannels: number;
  readonly length: number;
  readonly sampleRate: number;
  private readonly channels: Float32Array[];
  constructor(channels: number, length: number, sampleRate: number) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.channels = Array.from({ length: channels }, () => new Float32Array(length));
  }
  get duration() { return this.length / this.sampleRate; }
  getChannelData(c: number) {
    const data = this.channels[c];
    if (!data) throw new Error('IndexSizeError');
    return data;
  }
}

/** An oscillator or buffer source: it plays from `startAt` until `stopAt` (or its buffer runs out) and then ends. */
export class FakeSource extends FakeNode {
  startAt: number | null = null;
  stopAt: number | null = null;
  ended = false;
  onended: (() => void) | null = null;
  private readonly listeners: (() => void)[] = [];
  constructor(ctx: FakeAudioContext, kind: string) { super(ctx, kind); }

  addEventListener(type: string, listener: () => void) { if (type === 'ended') this.listeners.push(listener); }

  start(when = 0) {
    if (this.startAt !== null) throw new Error('InvalidStateError: started twice');
    this.startAt = Math.max(when, this.ctx.currentTime);
    this.ctx.playing.add(this);
    this.ctx.onStart(this);
  }

  stop(when = 0) {
    if (this.startAt === null) throw new Error('InvalidStateError: stopped before it started');
    this.stopAt = Math.max(when, this.ctx.currentTime);
  }

  /** When it falls silent for good, or null if it never will on its own. */
  get endsAt(): number | null {
    const own = this instanceof FakeBufferSource && this.buffer && !this.loop && this.startAt !== null ? this.startAt + this.buffer.duration : null;
    if (this.stopAt === null) return own;
    return own === null ? this.stopAt : Math.min(own, this.stopAt);
  }

  /** Ends it if its time has come, as the audio thread reports it to the page. */
  settle() {
    const end = this.endsAt;
    if (this.ended || end === null || end > this.ctx.currentTime) return;
    this.ended = true;
    this.ctx.playing.delete(this);
    this.onended?.();
    this.listeners.forEach(listener => listener());
  }
}

class FakeOscillator extends FakeSource {
  type = 'sine';
  readonly frequency: FakeParam;
  readonly detune: FakeParam;
  constructor(ctx: FakeAudioContext) { super(ctx, 'oscillator'); this.frequency = new FakeParam(ctx, 440); this.detune = new FakeParam(ctx, 0); }
}

class FakeBufferSource extends FakeSource {
  buffer: FakeBuffer | null = null;
  loop = false;
  constructor(ctx: FakeAudioContext) { super(ctx, 'buffer'); }
}

export class FakeAudioContext {
  /** Low, so the buffers music.ts fills are quick to make. */
  readonly sampleRate = 3000;
  readonly destination: FakeNode;
  readonly sources: FakeSource[] = [];
  /** Sources started and not yet ended. */
  readonly playing = new Set<FakeSource>();
  readonly analysers: FakeAnalyser[] = [];
  state: 'running' | 'suspended' = 'suspended';
  resumes = 0;
  suspends = 0;
  onStart: (source: FakeSource) => void = () => {};
  private readonly clock: FakeClock;
  private readonly latency: () => number;
  private base = 0;
  private runningSince: number | null = null;

  constructor(clock: FakeClock, latency: () => number = () => 0) {
    this.clock = clock;
    this.latency = latency;
    this.destination = new FakeNode(this, 'destination');
  }

  get currentTime() { return this.base + (this.runningSince === null ? 0 : Math.max(0, this.clock.now - this.runningSince)); }

  resume() {
    this.resumes++;
    if (this.runningSince === null) this.runningSince = this.clock.now + this.latency();
    this.state = 'running';
    return Promise.resolve();
  }

  suspend() {
    this.suspends++;
    this.base = this.currentTime;
    this.runningSince = null;
    this.state = 'suspended';
    return Promise.resolve();
  }

  /** Ends every source whose time has come; call it as the clock moves. */
  settle() { [...this.playing].forEach(source => source.settle()); }

  createGain() { return new FakeGain(this); }
  createBiquadFilter() { return new FakeFilter(this); }
  createDelay() { return new FakeDelay(this); }
  createStereoPanner() { return new FakePanner(this); }
  createDynamicsCompressor() { return new FakeCompressor(this); }
  createWaveShaper() { return Object.assign(new FakeNode(this, 'shaper'), { curve: null as Float32Array | null }); }
  createConvolver() { return Object.assign(new FakeNode(this, 'convolver'), { buffer: null as FakeBuffer | null }); }
  createAnalyser() {
    const analyser = new FakeAnalyser(this);
    this.analysers.push(analyser);
    return analyser;
  }
  /** An audio element's way into the graph: recorded tracks (fake-media.ts). */
  createMediaElementSource() { return new FakeNode(this, 'media'); }
  createOscillator() { return this.source(new FakeOscillator(this)); }
  createBufferSource() { return this.source(new FakeBufferSource(this)); }
  createBuffer(channels: number, length: number, sampleRate: number) { return new FakeBuffer(channels, length, sampleRate); }

  private source<T extends FakeSource>(source: T) {
    this.sources.push(source);
    return source;
  }
}

export const isOscillator = (source: FakeSource): source is FakeOscillator => source instanceof FakeOscillator;
export const isBufferSource = (source: FakeSource): source is FakeBufferSource => source instanceof FakeBufferSource;

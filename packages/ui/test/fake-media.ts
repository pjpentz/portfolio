import type { FakeClock } from './fake-clock.ts';

/**
 * Just enough of an audio element for music.ts's recorded tracks, on a fake clock. A
 * track's length comes from `lengths` by its URL. It's ready `delay` seconds after
 * it's given a source or asked to load (with preload other than "none") or to play, and then plays in step with
 * the clock. It makes no sound; tests read the decks instead. A source `fails` for
 * fires "error" when it would have started, as one that can't be fetched does.
 */
export class FakeMedia extends EventTarget {
  static clock: FakeClock;
  static delay: (src: string) => number = () => 0.1;
  static fails: (src: string) => boolean = () => false;
  static lengths: Record<string, number> = {};
  static made: FakeMedia[] = [];

  preload = 'auto';
  error: { code: number } | null = null;
  paused = true;
  /** "playing" listeners added and not yet fired or taken back. */
  waiting = 0;
  private url = '';
  private from = 0;
  private startedAt: number | null = null;
  private readyAt = Infinity;
  /** Changes with every new source, so a late start for an old one does nothing. */
  private generation = 0;

  constructor() {
    super();
    FakeMedia.made.push(this);
  }

  override addEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: AddEventListenerOptions | boolean) {
    const once = typeof options === 'object' && options.once === true;
    const signal = typeof options === 'object' ? options.signal : undefined;
    if (type !== 'playing' || !listener || !once || signal?.aborted) {
      super.addEventListener(type, listener, options);
      return;
    }
    // Counted until it fires once or its signal takes it back.
    let counted = true;
    const done = () => { if (counted) { counted = false; this.waiting -= 1; } };
    this.waiting += 1;
    signal?.addEventListener('abort', done, { once: true });
    super.addEventListener(type, event => {
      done();
      if (typeof listener === 'function') listener.call(this, event);
      else listener.handleEvent(event);
    }, options);
  }

  get src() { return this.url; }
  set src(value: string) {
    this.url = value;
    this.reset();
    if (this.url && this.preload !== 'none') this.readyAt = FakeMedia.clock.now + FakeMedia.delay(this.url);
  }

  getAttribute(name: string) {
    return name === 'src' && this.url ? this.url : null;
  }

  removeAttribute(name: string) {
    if (name === 'src') this.src = '';
  }

  load() {
    this.reset();
    if (this.url && this.preload === 'auto') this.readyAt = FakeMedia.clock.now + FakeMedia.delay(this.url);
  }

  play() {
    // An element whose load failed stays failed until it's given a source again.
    if (!this.url || this.error) return Promise.reject(new Error('NotSupportedError'));
    const clock = FakeMedia.clock, generation = this.generation;
    this.paused = false;
    if (this.readyAt === Infinity) this.readyAt = clock.now + FakeMedia.delay(this.url);
    clock.setTimeout(() => {
      if (generation !== this.generation || this.paused || this.startedAt !== null) return;
      if (FakeMedia.fails(this.url)) {
        this.error = { code: 2 };
        this.dispatchEvent(new Event('error'));
        return;
      }
      this.startedAt = clock.now;
      this.dispatchEvent(new Event('playing'));
    }, Math.max(0, this.readyAt - clock.now) * 1000);
    return Promise.resolve();
  }

  pause() {
    this.from = this.currentTime;
    this.startedAt = null;
    this.paused = true;
  }

  /** NaN until it has loaded, as a real element's is. */
  get duration() { return FakeMedia.clock.now >= this.readyAt ? this.length : NaN; }

  get currentTime() { return Math.min(this.length, this.startedAt === null ? this.from : this.from + FakeMedia.clock.now - this.startedAt); }
  set currentTime(time: number) {
    this.from = time;
    if (this.startedAt !== null) this.startedAt = FakeMedia.clock.now;
  }

  get ended() { return this.startedAt !== null && this.currentTime >= this.length; }

  /** Making sound: started and not yet at its end. */
  get playing() { return this.startedAt !== null && !this.ended; }

  private get length() { return FakeMedia.lengths[this.url.split('#')[0] ?? ''] ?? 0.1; }

  private reset() {
    this.generation += 1;
    this.error = null;
    this.paused = true;
    this.startedAt = null;
    this.readyAt = Infinity;
    this.from = Number(/#t=([\d.]+)/.exec(this.url)?.[1] ?? 0);
  }
}

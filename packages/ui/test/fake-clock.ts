import type { Timers } from '../src/music/music-lifecycle.ts';

type Timer = { id: number; at: number; run: () => void; every: number | null };

/**
 * The page's clock for tests: timers fire in order as time is advanced, never on
 * their own. `onFire` hears each one, so a test can check its invariants after
 * every timer as well as after every step.
 */
export class FakeClock implements Timers {
  /** Seconds since the page loaded. */
  now = 0;
  /** Set while a timer's callback runs. */
  firing = false;
  onFire: () => void = () => {};
  private timers = new Map<number, Timer>();
  private nextId = 1;

  setTimeout(run: () => void, ms: number) { return this.add(run, ms, null); }
  setInterval(run: () => void, ms: number) { return this.add(run, ms, ms); }
  clearInterval(id: number) { this.timers.delete(id); }

  get pending() { return this.timers.size; }

  /** Moves time forward by `seconds`, firing every timer that falls due on the way, in order. */
  advance(seconds: number) {
    const end = this.now + seconds;
    for (;;) {
      let next: Timer | undefined;
      for (const timer of this.timers.values()) if (timer.at <= end && (!next || timer.at < next.at || (timer.at === next.at && timer.id < next.id))) next = timer;
      if (!next) break;
      this.now = Math.max(this.now, next.at);
      if (next.every === null) this.timers.delete(next.id);
      else next.at += Math.max(next.every, 4) / 1000;
      this.firing = true;
      try { next.run(); } finally { this.firing = false; }
      this.onFire();
    }
    this.now = end;
  }

  private add(run: () => void, ms: number, every: number | null) {
    const id = this.nextId++;
    this.timers.set(id, { id, at: this.now + Math.max(0, ms) / 1000, run, every });
    return id;
  }
}

/** A seeded random number generator (mulberry32), so a failing sequence can be replayed. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

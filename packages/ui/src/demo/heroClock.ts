// A home card's hero clock, as plain code so a test can run it without React:
// how fast scene time runs as the card starts, and where a card that stops comes
// to rest. The engine's usePlayback can't ramp its speed or choose where to stop,
// so the card's hero keeps its own clock.

import { clamp01, cubicBezier, type Ease } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';

/** A stretch of scene time, in seconds, that makes a good still. */
export type RestWindow = readonly [number, number];

/** A change of playback speed, eased like a tape motor starting or running down. 1 is real time. */
export type SpeedRamp = { from: number; to: number; start: number; duration: number; ease: Ease };

/** Speeding up when the card comes alive: quick, as a reveal. */
export const RAMP_UP = { duration: motionTokens.duration.base.value, ease: cubicBezier(...motionTokens.easing.standard.value) };

export const ramp = (from: number, to: number, start: number, shape: { duration: number; ease: Ease }): SpeedRamp => ({ from, to, start, ...shape });
export const STOPPED: SpeedRamp = { from: 0, to: 0, start: 0, duration: 1, ease: p => p };

/** The speed a ramp has reached at `now`, in milliseconds. */
export const speedAt = (r: SpeedRamp, now: number) => r.from + (r.to - r.from) * r.ease(clamp01((now - r.start) / r.duration));

/** Whether a ramp has finished. */
export const settled = (r: SpeedRamp, now: number) => now >= r.start + r.duration;

/** How far inside a window a card that stops between takes comes to rest. */
const MARGIN = 0.05;

const inWindow = (t: number, windows: readonly RestWindow[]) => windows.some(([start, end]) => t >= start && t <= end);

/** Scene seconds from `t` to just inside the next window, wrapping past the loop's end. */
function secondsToNextWindow(t: number, windows: readonly RestWindow[], duration: number) {
  const starts = windows.map(([start]) => start + MARGIN);
  const ahead = starts.filter(start => start > t);
  const next = ahead.length > 0 ? Math.min(...ahead) : Math.min(...starts) + duration;
  return next - t;
}

/** A good still at or after `t`: `t` itself inside a rest window, otherwise just inside the next one. */
export function restFrame(t: number, windows: readonly RestWindow[], duration: number): number {
  if (windows.length === 0 || inWindow(t, windows)) return t;
  return (t + secondsToNextWindow(t, windows, duration)) % duration;
}

/**
 * What the card asks of its clock:
 *  - play: speed up to real time, while the card is on screen.
 *  - stop: stop at once. Used when nobody is watching: the card left the screen,
 *    the tab is hidden, or reduced motion came on.
 */
export type ClockRequest = 'play' | 'stop';

/** Scene time for one hero card. `time` is what to show. */
export class HeroClock {
  readonly duration: number;
  time: number;
  windows: readonly RestWindow[] = [];
  private speed: SpeedRamp = STOPPED;

  constructor(duration: number, start: number) {
    this.duration = duration;
    this.time = start;
  }

  /** Applies a request at `now` (ms). Returns whether the clock needs animation frames. */
  request(request: ClockRequest, now: number): boolean {
    const speed = speedAt(this.speed, now);
    if (request === 'play') {
      this.speed = ramp(speed, 1, now, RAMP_UP);
      return true;
    }
    // Stopped. A card held between takes would show an empty or half-drawn
    // frame for a moment when it's seen again, so it moves to the next good
    // still now, while nobody is watching.
    this.speed = STOPPED;
    this.time = restFrame(this.time, this.windows, this.duration);
    return false;
  }

  /** Advances by one animation frame, `elapsed` seconds long, ending at `now` (ms). Returns whether it needs more frames. */
  tick(now: number, elapsed: number): boolean {
    // Cap the step so a stalled frame never skips a whole beat.
    const step = Math.min(elapsed, 0.1) * speedAt(this.speed, now);
    this.time = (this.time + step) % this.duration;
    return !(this.speed.to === 0 && settled(this.speed, now));
  }
}

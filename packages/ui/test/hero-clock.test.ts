import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeroClock, ramp, RAMP_UP, restFrame, settled, speedAt, type RestWindow } from '../src/demo/heroClock.ts';

// The home card's hero clock: where a card comes to rest, how its speed
// ramps, and what it does as the card leaves and returns to view.

/** Shaped like the Saywave hero: four takes, with the pill gone or half-drawn between them. */
const WINDOWS: RestWindow[] = [[1, 4], [6, 9], [11, 14], [16, 19]];
const DURATION = 20;
const inWindow = (t: number) => WINDOWS.some(([start, end]) => t >= start && t <= end);
const close = (actual: number | null, expected: number) => assert.ok(actual !== null && Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

/** Runs the clock's animation frames at 60 fps until it stops or `seconds` pass. Returns the last frame's time, in ms. */
function run(clock: HeroClock, from: number, seconds: number) {
  let now = from;
  for (let i = 0; i < seconds * 60; i++) {
    now += 1000 / 60;
    if (!clock.tick(now, 1 / 60)) break;
  }
  return now;
}

test('without windows, any frame will do', () => {
  assert.equal(restFrame(5, [], DURATION), 5);
});

test('a rest frame is the time itself inside a window, else just inside the next', () => {
  assert.equal(restFrame(2, WINDOWS, DURATION), 2);
  close(restFrame(5, WINDOWS, DURATION), 6.05);
  close(restFrame(19.5, WINDOWS, DURATION), 1.05);
});

test('ramps start where they are and settle on their target', () => {
  const up = ramp(0, 1, 1000, RAMP_UP);
  assert.equal(speedAt(up, 1000), 0);
  assert.equal(speedAt(up, 1000 + RAMP_UP.duration), 1);
  assert.ok(settled(up, 1000 + RAMP_UP.duration));
  assert.ok(!settled(up, 1000 + RAMP_UP.duration / 2));
});

// Codex round 1: a card that left view between takes stayed empty when it came back.
test('leaving view between takes stops on a take and holds it', () => {
  const clock = new HeroClock(DURATION, 3.5);
  clock.windows = WINDOWS;
  clock.request('play', 0);
  const now = run(clock, 0, 1.1);
  assert.ok(!inWindow(clock.time), `${clock.time} should be between takes`);
  // The card scrolls out of view: it stops at once, on the next take.
  assert.equal(clock.request('stop', now), false);
  assert.ok(inWindow(clock.time), `${clock.time} should show the pill`);
  const held = clock.time;
  assert.equal(clock.tick(now + 16, 1 / 60), false);
  assert.equal(clock.time, held);
});

test('an always-on card that left view between takes resumes from a take', () => {
  const clock = new HeroClock(DURATION, 3.5);
  clock.windows = WINDOWS;
  clock.request('play', 0);
  const now = run(clock, 0, 1.1);
  clock.request('stop', now);
  assert.ok(inWindow(clock.time));
  assert.ok(clock.request('play', now + 2000));
});

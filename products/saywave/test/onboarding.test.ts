// The onboarding window's time-derived parts: the intro band's tape must be a pure
// function of time like the other visualizers, and the practice text and window
// resize must follow the app's own numbers.
//
// Run with `pnpm --filter @portfolio/ui-saywave test`.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { ONBOARDING_WINDOW, typedCharacters, typingSeconds, WINDOW_RESIZE_SECONDS, windowHeightAt } from '../src/onboarding/wizard.ts';
import { IntroTapeVisualizer, type PaintTarget } from '../src/visualizer/sources.ts';

/** A 2D context that records every call and property write instead of drawing. */
function recorder() {
  const log: string[] = [];
  const format = (value: unknown) => (typeof value === 'number' ? value.toFixed(5) : typeof value === 'object' && value ? '[object]' : String(value));
  const fields: Record<string, unknown> = { canvas: {} };
  const ctx = new Proxy(fields, {
    get(target, key) {
      if (typeof key !== 'string') return undefined;
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        log.push(`${key}(${args.map(format).join(',')})`);
        return key === 'createLinearGradient' ? { addColorStop: (...stop: unknown[]) => log.push(`stop(${stop.map(format).join(',')})`) } : undefined;
      };
    },
    set(target, key, value) {
      log.push(`${String(key)}=${format(value)}`);
      target[String(key)] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, log };
}

function frameHash(source: IntroTapeVisualizer, t: number) {
  const main = recorder();
  const layer = recorder();
  const target: PaintTarget = { ctx: main.ctx, layer: () => layer.ctx, paletteId: 'infrared', theme: 'light' };
  source.paint(target, t);
  return createHash('sha1').update(`${main.log.join('\n')}|${layer.log.join('\n')}`).digest('hex');
}

const make = (mount: number) => new IntroTapeVisualizer({ styleId: 'classicTape', width: 400, height: 128, mount, speed: 0.12 });
const frames = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 60) }, (_, i) => from + i / 60);

test("the intro band's tape doesn't depend on how it was reached", () => {
  const times = frames(0, 3);
  const played = make(0);
  const forward = times.map(t => frameHash(played, t));
  assert.deepEqual([...times].reverse().map(t => frameHash(played, t)).reverse(), forward, 'scrubbing backward matches playback');
  const jumped = make(0);
  const order = times.map((_, i) => i).sort((a, b) => ((a * 7919) % 211) - ((b * 7919) % 211));
  const shuffled: string[] = [];
  for (const i of order) shuffled[i] = frameHash(jumped, times[i] ?? 0);
  assert.deepEqual(shuffled, forward, 'jumping around matches playback');
  assert.ok(new Set(forward).size > times.length / 8, 'the tape drifts');
});

test('a band that mounted earlier shows the frame a later one reaches at the same age', () => {
  // The scene's loop: the opening band has already run as long as the closing one will have.
  const closing = make(10);
  const opening = make(-1.65);
  assert.equal(frameHash(opening, 0), frameHash(closing, 11.65));
  assert.equal(frameHash(opening, 1), frameHash(closing, 12.65));
  assert.notEqual(frameHash(opening, 0), frameHash(opening, 1));
});

test("the practice text types at the app's pace", () => {
  const length = 'Hey, this is my first dictation with Saywave.'.length;
  // ceil(45 / 32) = 2 characters a tick, ticks 22 ms apart, the first one at once.
  assert.equal(typedCharacters(length, -0.001), 0);
  assert.equal(typedCharacters(length, 0), 2);
  assert.equal(typedCharacters(length, 0.022), 4);
  assert.equal(typedCharacters(length, 0.0439), 4);
  assert.equal(typedCharacters(length, typingSeconds(length)), length);
  assert.equal(typedCharacters(length, 10), length);
  assert.ok(Math.abs(typingSeconds(length) - 22 * 0.022) < 1e-9, 'twenty-three ticks, the last of them at 22 × 22 ms');
  assert.equal(typedCharacters(10, 0), 1, 'a short result adds one character a tick');
});

test('the window animates between its two heights and rests on them', () => {
  assert.equal(windowHeightAt(ONBOARDING_WINDOW.introHeight, ONBOARDING_WINDOW.interiorHeight, 0), 274);
  assert.equal(windowHeightAt(ONBOARDING_WINDOW.introHeight, ONBOARDING_WINDOW.interiorHeight, WINDOW_RESIZE_SECONDS), 424);
  assert.equal(windowHeightAt(ONBOARDING_WINDOW.interiorHeight, ONBOARDING_WINDOW.introHeight, 5), 274);
  const middle = windowHeightAt(274, 424, WINDOW_RESIZE_SECONDS / 2);
  assert.ok(Math.abs(middle - 349) < 1e-6, 'ease in and out is symmetric');
});

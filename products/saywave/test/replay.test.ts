// The visualizers must be pure functions of time: the same moment draws the
// same frame whether it is reached by playing forward, scrubbing backward or
// jumping straight to it. Each frame's canvas calls are recorded and compared.
//
// Run with `pnpm --filter @portfolio/ui-saywave test`. Saywave's TapeHistory uses
// a TypeScript parameter property, so Node needs --experimental-transform-types.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import type { VisualizerStyleId } from '../src/vendor/common/types/visualizer.ts';
import { LiveVisualizer, LoaderVisualizer, PreviewVisualizer, type PaintTarget, type VisualizerSource } from '../src/visualizer/sources.ts';
import { scriptedVoice } from '../src/voice.ts';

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

function frameHash(source: VisualizerSource, t: number) {
  const main = recorder();
  const layer = recorder();
  const target: PaintTarget = { ctx: main.ctx, layer: () => layer.ctx, paletteId: 'bloom', theme: 'light' };
  source.paint(target, t);
  return createHash('sha1').update(`${main.log.join('\n')}|${layer.log.join('\n')}`).digest('hex');
}

const voice = scriptedVoice(
  [
    { start: 0.55, text: 'Pixel in cobalt reads well' },
    { start: 3.6, text: 'in dark mode.' },
    { start: 6.2, text: 'Keep the parade loader short.' },
  ],
  { seed: 'test' },
);
const frames = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 60) }, (_, i) => from + i / 60);

test('the scripted voice is the same every time and plausible as speech', () => {
  const again = scriptedVoice([{ start: 0.55, text: 'Pixel in cobalt reads well' }, { start: 3.6, text: 'in dark mode.' }, { start: 6.2, text: 'Keep the parade loader short.' }], { seed: 'test' });
  let serial = 0;
  let active = 0;
  for (let frame = -60; frame < 9 * 60; frame++) {
    const features = voice.at(frame);
    assert.deepEqual(features, again.at(frame));
    assert.ok(features.onsetSerial >= serial, 'onsetSerial never goes back');
    serial = features.onsetSerial;
    if (features.speechActive) active++;
    assert.ok(Math.abs(features.low + features.mid + features.high - 1) < 1e-6, 'bands sum to 1');
  }
  assert.ok(serial >= 10, `one onset per syllable or so, got ${serial}`);
  assert.ok(active > 3 * 60 && active < 6 * 60, `speech gate open for the 3.5 s of words plus its 160 ms hangs, got ${active} frames`);
  assert.equal(voice.at(-600).speechActive, false);
});

for (const styleId of ['classicTape', 'stitches', 'pixel', 'braid'] as VisualizerStyleId[]) {
  test(`${styleId}: tape and loader frames don't depend on how they were reached`, () => {
    const make = () => {
      const live = new LiveVisualizer({ styleId, start: 0.3, voice, presentation: t => (t < 2 ? 'compact' : 'tape'), seed: `test-${styleId}` });
      const loader = new LoaderVisualizer({ styleId, start: 7.8, from: live, presentation: 'tape' });
      return (t: number) => frameHash(t < 7.8 ? live : loader, t);
    };
    const times = frames(0.3, 9.2);
    const played = make();
    const forward = times.map(played);
    assert.deepEqual([...times].reverse().map(played).reverse(), forward, 'scrubbing backward matches playback');
    assert.deepEqual(times.map(played), forward, 'repainting the same moment matches');
    const jumped = make();
    const order = times.map((_, i) => i).sort((a, b) => ((a * 7919) % 211) - ((b * 7919) % 211));
    const shuffled: string[] = [];
    for (const i of order) shuffled[i] = jumped(times[i] ?? 0);
    assert.deepEqual(shuffled, forward, 'jumping around matches playback');
    assert.ok(new Set(forward).size > times.length / 4, 'the frames actually move');
  });
}

test('Appearance previews play while hovered, coast to a stop, and replay identically', () => {
  for (const styleId of ['stitches', 'braid', 'pixel'] as VisualizerStyleId[]) {
    const make = () => new PreviewVisualizer({ styleId, mount: 1, presentation: 'tape', animate: t => t >= 1.5 && t < 2.8 });
    const times = frames(1, 5);
    const forward = times.map(t => frameHash(make(), t));
    const one = make();
    assert.deepEqual([...times].reverse().map(t => frameHash(one, t)).reverse(), forward);
    const still = forward.slice(0, 25);
    assert.equal(new Set(still).size, 1, 'a preview holds its frame until hovered');
    assert.equal(new Set(forward.slice(-30)).size, 1, 'and stops again after the coast');
    assert.ok(new Set(forward).size > 10, 'it plays while hovered');
  }
});

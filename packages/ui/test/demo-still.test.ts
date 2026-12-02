// A hero's still asks for its image again after it fails, including a failure
// that happened in the prerendered page before React was listening.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import './dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { DemoStill } = await import('../src/demo/DemoStill.tsx');

const files = { light: { small: '/s-l-s.avif', large: '/s-l-l.avif' }, dark: { small: '/s-d-s.avif', large: '/s-d-l.avif' } };
const frame = { shot: { rect: { x: 0, y: 0, width: 100, height: 75 }, scale: 1, pad: 0, align: { x: 0.5, y: 0.5 } }, crop: { x: 0, y: 0, width: 100, height: 75 } };
const still = { motion: { ...frame, ...files }, reduced: { ...frame, ...files }, priority: true };

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  mock.timers.reset();
  mock.restoreAll();
});

/** Makes every image read as a request that ended without a picture. */
function failedImages() {
  mock.getter(HTMLImageElement.prototype, 'complete', () => true);
  mock.getter(HTMLImageElement.prototype, 'naturalWidth', () => 0);
}

test('a still that failed before React was listening is asked for again', async () => {
  failedImages();
  await act(async () => root.render(h(DemoStill, still)));
  const first = container.querySelector('img');
  assert.ok(first);
  await act(async () => mock.timers.tick(8000));
  const next = container.querySelector('img');
  assert.ok(next);
  assert.notEqual(next, first, 'a new image, so the browser fetches again');
});

test('the connection returning asks at once', async () => {
  failedImages();
  await act(async () => root.render(h(DemoStill, still)));
  const first = container.querySelector('img');
  await act(async () => { window.dispatchEvent(new Event('online')); });
  assert.notEqual(container.querySelector('img'), first);
});

test('a still that loaded is left alone', async () => {
  mock.getter(HTMLImageElement.prototype, 'complete', () => true);
  mock.getter(HTMLImageElement.prototype, 'naturalWidth', () => 1600);
  await act(async () => root.render(h(DemoStill, still)));
  const first = container.querySelector('img');
  await act(async () => mock.timers.tick(30000));
  assert.equal(container.querySelector('img'), first);
});

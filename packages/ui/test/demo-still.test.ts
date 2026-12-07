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
  await act(async () => root.render(h(DemoStill, { image: still })));
  const first = container.querySelector('img');
  assert.ok(first);
  await act(async () => mock.timers.tick(8000));
  const next = container.querySelector('img');
  assert.ok(next);
  assert.notEqual(next, first, 'a new image, so the browser fetches again');
});

test('the connection returning asks at once', async () => {
  failedImages();
  await act(async () => root.render(h(DemoStill, { image: still })));
  const first = container.querySelector('img');
  await act(async () => { window.dispatchEvent(new Event('online')); });
  assert.notEqual(container.querySelector('img'), first);
});

test('a still that loaded is left alone', async () => {
  mock.getter(HTMLImageElement.prototype, 'complete', () => true);
  mock.getter(HTMLImageElement.prototype, 'naturalWidth', () => 1600);
  await act(async () => root.render(h(DemoStill, { image: still })));
  const first = container.querySelector('img');
  await act(async () => mock.timers.tick(30000));
  assert.equal(container.querySelector('img'), first);
});

test('eager stills render immediately at low fetch priority while priority stills fetch high', async () => {
  await act(async () => root.render(h(DemoStill, { image: { motion: still.motion, reduced: still.reduced, eager: true } })));
  const eagerImg = container.querySelector('img');
  assert.ok(eagerImg, 'eager still renders in initial HTML without waiting for intersection');
  assert.equal(eagerImg.getAttribute('loading'), 'eager');
  assert.equal(eagerImg.getAttribute('fetchpriority'), 'low');

  await act(async () => root.render(h(DemoStill, { image: still })));
  const priorityImg = container.querySelector('img');
  assert.ok(priorityImg);
  assert.equal(priorityImg.getAttribute('loading'), 'eager');
  assert.equal(priorityImg.getAttribute('fetchpriority'), 'high');
});

test('a lazy still skips rendering once the live scene is already ready', async () => {
  await act(async () => root.render(h(DemoStill, { image: { motion: still.motion, reduced: still.reduced }, skip: true })));
  assert.equal(container.querySelector('img'), null);
});

// Coded stills: the prerendered page's markup is kept as it shipped, and a page
// reached inside the site, which has none, shows the image still.
const { hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const frameHtml = '<div class="still-frame" data-still="x"><div class="demo-stage still-stage"><p>Frame</p></div></div>';

test('a prerendered page keeps its coded still as it shipped, hidden from assistive tech and out of the focus order', async () => {
  // A page of its own, without the root beforeEach made.
  const page = document.createElement('div');
  document.body.append(page);
  page.innerHTML = renderToString(h(DemoStill, { image: still, markup: { html: frameHtml } }));
  const shipped = page.querySelector('.still-markup');
  assert.ok(shipped);
  assert.equal(shipped.getAttribute('aria-hidden'), 'true');
  assert.ok(shipped.hasAttribute('inert'));
  assert.equal(page.querySelector('picture'), null, 'no image still, so its file is never fetched');
  const loads: unknown[] = [];
  const errors = mock.method(console, 'error', () => {});
  let hydrated: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    // In the browser the markup is undefined: the page already holds it.
    hydrated = hydrateRoot(page, h(DemoStill, { image: still, markup: {}, onLoad: (info: unknown) => loads.push(info) }));
  });
  assert.equal(page.querySelector('.still-markup'), shipped, 'the same element');
  assert.equal(shipped.innerHTML, frameHtml);
  assert.deepEqual(loads, [{ followsTheme: true }]);
  assert.equal(errors.mock.callCount(), 0, 'no hydration warnings');
  await act(async () => hydrated?.unmount());
  page.remove();
});

test('a page reached inside the site shows the image still instead', async () => {
  await act(async () => root.render(h(DemoStill, { image: still, markup: {} })));
  assert.equal(container.querySelector('.still-markup'), null);
  assert.ok(container.querySelector('picture img'));
});

test('without an image, a page reached inside the site shows no still', async () => {
  await act(async () => root.render(h(DemoStill, { markup: {} })));
  assert.equal(container.innerHTML, '');
});

test('a prerendered priority image still emits responsive image preloads, and a lazy or coded still does not', () => {
  const priorityHtml = renderToString(h(DemoStill, { image: still }));
  assert.ok(priorityHtml.includes('rel="preload"'), 'priority still preloads its responsive sources');
  assert.ok(priorityHtml.includes('as="image"'));
  assert.ok(priorityHtml.includes('fetchPriority="high"') || priorityHtml.includes('fetchpriority="high"'));
  assert.ok(priorityHtml.includes('/s-l-s.avif'));
  assert.ok(priorityHtml.includes('/s-d-l.avif'));

  const lazyHtml = renderToString(h(DemoStill, { image: { motion: still.motion, reduced: still.reduced } }));
  assert.ok(!lazyHtml.includes('rel="preload"'), 'lazy still does not emit preload links');

  const codedHtml = renderToString(h(DemoStill, { image: still, markup: { html: frameHtml } }));
  assert.ok(!codedHtml.includes('rel="preload"'), 'coded still does not preload fallback image');
});

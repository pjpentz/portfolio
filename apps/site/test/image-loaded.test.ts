// An Archive or Photos card stops breathing once its images settle, loaded or
// broken, including an image that failed in the prerendered page before React
// was listening for its error.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import '../../../packages/ui/test/dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { useImageLoaded, useImagesLoaded } = await import('../app/after-hours/useImageLoaded.ts');

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;
let loading: boolean | undefined;

function One() {
  const img = useImageLoaded('/a.avif');
  loading = img.loading;
  return h('img', { ref: img.ref, src: '/a.avif', alt: '', onLoad: img.onLoad, onError: img.onError });
}

function Set() {
  const tracker = useImagesLoaded(['/a.avif', '/b.avif']);
  loading = tracker.anyLoading;
  return h('div', null, ['/a.avif', '/b.avif'].map(src => h('img', { key: src, ref: tracker.bind(src), src, alt: '', onError: () => tracker.markSettled(src) })));
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  loading = undefined;
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  mock.restoreAll();
});

/** Makes every image read as settled before React mounted it, with or without a picture. */
function settledImages(naturalWidth: number) {
  mock.getter(HTMLImageElement.prototype, 'complete', () => true);
  mock.getter(HTMLImageElement.prototype, 'naturalWidth', () => naturalWidth);
}

test('an image that failed before React was listening stops the loader', async () => {
  settledImages(0);
  await act(async () => root.render(h(One)));
  assert.equal(loading, false);
});

test('an image still on its way keeps the loader until its error arrives', async () => {
  mock.getter(HTMLImageElement.prototype, 'complete', () => false);
  await act(async () => root.render(h(One)));
  assert.equal(loading, true);
  await act(async () => container.querySelector('img')?.dispatchEvent(new Event('error')));
  assert.equal(loading, false);
});

test('a set whose images settled before React, one of them broken, stops the loader', async () => {
  settledImages(0);
  await act(async () => root.render(h(Set)));
  assert.equal(loading, false);
});

test('a set loaded before React stops the loader', async () => {
  settledImages(640);
  await act(async () => root.render(h(Set)));
  assert.equal(loading, false);
});

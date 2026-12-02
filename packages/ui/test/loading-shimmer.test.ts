// A highlight's empty frame shows it's loading only after a second and a half in
// view with nothing drawn, and the shimmer leaves once the scene is ready.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { setShare } from './dom.ts';

const { act, createElement: h, useRef } = await import('react');
const { createRoot } = await import('react-dom/client');
const { useLoadingShimmer } = await import('../src/demo/DemoPlayback.tsx');

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;
let shimmer: ReturnType<typeof useLoadingShimmer> = false;

function Probe({ enabled = true, done = false }: { enabled?: boolean; done?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  shimmer = useLoadingShimmer(host, { enabled, done });
  return h('div', { ref: host, 'data-host': '' });
}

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
});

const host = () => container.querySelector('[data-host]') as Element;
const render = (props: { enabled?: boolean; done?: boolean } = {}) => act(async () => root.render(h(Probe, props)));
const tick = (ms: number) => act(async () => mock.timers.tick(ms));

test('a demo ready within a second and a half never shows it', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(1000);
  await render({ done: true });
  await tick(5000);
  assert.equal(shimmer, false);
});

test('a demo still loading after a second and a half in view shows it until ready', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(1499);
  assert.equal(shimmer, false);
  await tick(1);
  assert.equal(shimmer, 'on');
  await render({ done: true });
  assert.equal(shimmer, 'leaving');
  await tick(320);
  assert.equal(shimmer, false);
});

test('only time in view counts', async () => {
  await render();
  await tick(5000);
  assert.equal(shimmer, false, 'loading out of view shows nothing');
  await act(async () => setShare(host(), 1));
  await tick(1000);
  await act(async () => setShare(host(), 0));
  await tick(1000);
  assert.equal(shimmer, false, 'the wait starts over after leaving view');
  await act(async () => setShare(host(), 1));
  await tick(1500);
  assert.equal(shimmer, 'on');
});

test('a demo over a still never shows it', async () => {
  await render({ enabled: false });
  await act(async () => setShare(host(), 1));
  await tick(5000);
  assert.equal(shimmer, false);
});

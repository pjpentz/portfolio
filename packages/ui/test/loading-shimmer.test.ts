// A demo's empty frame shows it's loading only after 350 ms in view with
// nothing drawn, and the shimmer leaves once the still or scene is ready. A
// still that stops covering it brings it back; a finished scene never does.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { setShare } from './dom.ts';

const { act, createElement: h, useRef } = await import('react');
const { createRoot } = await import('react-dom/client');
const { useLoadingShimmer } = await import('../src/demo/DemoPlayback.tsx');

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;
let shimmer: ReturnType<typeof useLoadingShimmer> = false;

type ProbeProps = { enabled?: boolean; done?: boolean; finished?: boolean; covered?: boolean };

function Probe({ enabled = true, done = false, finished = done, covered = false }: ProbeProps) {
  const host = useRef<HTMLDivElement>(null);
  shimmer = useLoadingShimmer(host, { enabled, finished, covered });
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
const render = (props: ProbeProps = {}) => act(async () => root.render(h(Probe, props)));
const tick = (ms: number) => act(async () => mock.timers.tick(ms));

test('a demo ready within 350 ms never shows it', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(250);
  await render({ done: true });
  await tick(5000);
  assert.equal(shimmer, false);
});

test('a demo still loading after 350 ms in view shows it until ready', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(349);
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
  await tick(200);
  await act(async () => setShare(host(), 0));
  await tick(200);
  assert.equal(shimmer, false, 'the wait starts over after leaving view');
  await act(async () => setShare(host(), 1));
  await tick(350);
  assert.equal(shimmer, 'on');
});

test('a demo already cached never shows it', async () => {
  await render({ enabled: false });
  await act(async () => setShare(host(), 1));
  await tick(5000);
  assert.equal(shimmer, false);
});

test('a hero whose still is slow shows the shimmer after 350 ms until the still arrives', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(349);
  assert.equal(shimmer, false);
  await tick(1);
  assert.equal(shimmer, 'on');
  await render({ covered: true });
  assert.equal(shimmer, 'leaving');
  await tick(320);
  assert.equal(shimmer, false);
});

test('a still that stops covering the frame brings it back after the delay, while the scene is on its way', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(350);
  await render({ covered: true });
  await tick(320);
  assert.equal(shimmer, false);
  await render({ covered: false });
  await tick(349);
  assert.equal(shimmer, false, 'nothing before the delay');
  await tick(1);
  assert.equal(shimmer, 'on');
});

test('a still that stops covering the frame while it fades out keeps it on', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(350);
  await render({ covered: true });
  assert.equal(shimmer, 'leaving');
  await render({ covered: false });
  assert.equal(shimmer, 'on');
});

test('a scene that has finished stays finished', async () => {
  await render();
  await act(async () => setShare(host(), 1));
  await tick(350);
  await render({ finished: true });
  await tick(320);
  assert.equal(shimmer, false);
  await render({ finished: false });
  await tick(5000);
  assert.equal(shimmer, false, 'a failed scene arriving later never breathes again');
});

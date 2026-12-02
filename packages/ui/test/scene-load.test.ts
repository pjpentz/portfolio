// A demo's scene code: one more try after a failed download, then the failure.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { setShare } from './dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { useSceneNearView } = await import('../src/demo/DemoPlayback.tsx');
const { useRef } = await import('react');

type Load = () => Promise<never>;

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;
let state: { scene: unknown; failed: boolean } = { scene: null, failed: false };

function Probe({ load }: { load: Load }) {
  const host = useRef<HTMLDivElement>(null);
  state = useSceneNearView(host, load as never);
  return h('div', { ref: host, 'data-host': '' });
}

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  mock.method(console, 'error', () => {});
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  mock.timers.reset();
  mock.restoreAll();
});

const settle = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });

async function show(load: Load) {
  await act(async () => root.render(h(Probe, { load })));
  await act(async () => setShare(container.querySelector('[data-host]') as Element, 1));
  await settle();
}

test('a failed download is tried once more and then loads', async () => {
  const scene = { id: 'scene' };
  let calls = 0;
  const load = (() => (++calls === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(scene))) as unknown as Load;
  await show(load);
  assert.equal(calls, 1);
  assert.equal(state.failed, false, 'not failed while a retry waits');
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(calls, 2);
  assert.equal(state.scene, scene);
  assert.equal(state.failed, false);
});

test('two failures in a row show the failure', async () => {
  let calls = 0;
  const load = (() => { calls++; return Promise.reject(new Error('offline')); }) as Load;
  await show(load);
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(calls, 2);
  assert.equal(state.failed, true);
});

test('leaving the page cancels a waiting retry', async () => {
  let calls = 0;
  const load = (() => { calls++; return Promise.reject(new Error('offline')); }) as Load;
  await show(load);
  await act(async () => root.render(h('div')));
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(calls, 1);
});

const { restoreFailedStylesheets, setSceneStylesheets } = await import('../src/demo/DemoPlayback.tsx');
const HREF = '/assets/scene-AbCd1234.css';

/** A stylesheet that failed, and the one restoreFailedStylesheets adds in its place, caught before the test DOM fetches it. */
function failedStylesheet() {
  const old = document.createElement('link');
  old.rel = 'stylesheet';
  old.setAttribute('href', HREF);
  // Chrome gives a failed stylesheet an empty sheet.
  Object.defineProperty(old, 'sheet', { value: { cssRules: [] } });
  document.head.insertBefore(old, null);
  const added: HTMLLinkElement[] = [];
  mock.method(document.head, 'append', (node: HTMLLinkElement) => {
    added.push(node);
  });
  return {
    old,
    again: () => {
      const link = added[0];
      assert.ok(link, 'asks for the stylesheet again');
      assert.equal(link.getAttribute('href'), HREF);
      return link;
    },
  };
}

test('with no failed stylesheet, a scene mounts as it is', async () => {
  assert.equal(await restoreFailedStylesheets('a'), true);
});

test('a failed stylesheet is fetched again before the scene mounts', async () => {
  const { old, again } = failedStylesheet();
  const restored = restoreFailedStylesheets('a');
  await Promise.resolve();
  again().dispatchEvent(new Event('load'));
  assert.equal(await restored, true);
  assert.equal(old.isConnected, false, 'the failed link is replaced');
});

test('a stylesheet that fails again keeps the scene out', async () => {
  const { old, again } = failedStylesheet();
  const restored = restoreFailedStylesheets('a');
  await Promise.resolve();
  again().dispatchEvent(new Event('error'));
  assert.equal(await restored, false);
  old.remove();
});

test("another scene's failed stylesheet doesn't hold this one", async () => {
  const { old } = failedStylesheet();
  setSceneStylesheets(async id => (id === 'a' ? [HREF] : ['/assets/b-AbCd1234.css']));
  assert.equal(await restoreFailedStylesheets('b'), true);
  setSceneStylesheets(undefined);
  old.remove();
});

test('a failed stylesheet two scenes share holds both until it loads', async () => {
  const { old, again } = failedStylesheet();
  setSceneStylesheets(async () => [HREF]);
  const restored = restoreFailedStylesheets('b');
  for (let i = 0; i < 5; i++) await Promise.resolve();
  again().dispatchEvent(new Event('error'));
  assert.equal(await restored, false);
  setSceneStylesheets(undefined);
  old.remove();
});

test('a stylesheet lookup that fails falls back to every failed stylesheet', async () => {
  const { old, again } = failedStylesheet();
  setSceneStylesheets(() => Promise.reject(new Error('body cut off')));
  const restored = restoreFailedStylesheets('b');
  for (let i = 0; i < 5; i++) await Promise.resolve();
  again().dispatchEvent(new Event('load'));
  assert.equal(await restored, true);
  setSceneStylesheets(undefined);
  old.remove();
});

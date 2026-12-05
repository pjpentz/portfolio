// A demo's scene code: tries again after a failed download, the failure shown after
// two in a row, and more tries while the page is open until it loads.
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

/** A loader that fails its first `failures` calls, then loads. */
function flaky(failures: number) {
  const scene = { id: 'scene' };
  const counter = { calls: 0 };
  const load = (() => (++counter.calls <= failures ? Promise.reject(new Error('offline')) : Promise.resolve(scene))) as unknown as Load;
  return { scene, counter, load };
}

test('a scene that keeps failing keeps trying, further apart, and loads in the end', async () => {
  const { scene, counter, load } = flaky(3);
  await show(load);
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(counter.calls, 2);
  assert.equal(state.failed, true);
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(counter.calls, 2, 'the third try waits longer');
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(counter.calls, 3);
  await act(async () => mock.timers.tick(8000));
  await settle();
  assert.equal(counter.calls, 4);
  assert.equal(state.scene, scene);
  assert.equal(state.failed, false, 'the failure clears once it loads');
});

test('the connection coming back tries at once', async () => {
  const { scene, counter, load } = flaky(2);
  await show(load);
  await act(async () => mock.timers.tick(2000));
  await settle();
  assert.equal(state.failed, true);
  await act(async () => { window.dispatchEvent(new Event('online')); });
  await settle();
  assert.equal(counter.calls, 3);
  assert.equal(state.scene, scene);
});

test('a failed scene away from the screen waits until it nears it again', async () => {
  const { scene, counter, load } = flaky(1);
  await show(load);
  const host = container.querySelector('[data-host]') as Element;
  await act(async () => setShare(host, 0));
  await act(async () => mock.timers.tick(30000));
  await settle();
  assert.equal(counter.calls, 1, 'no tries while it is away');
  await act(async () => setShare(host, 1));
  await settle();
  assert.equal(counter.calls, 2);
  assert.equal(state.scene, scene);
});

test('once loaded, it stops listening', async () => {
  const { counter, load } = flaky(0);
  await show(load);
  assert.equal(counter.calls, 1);
  await act(async () => { window.dispatchEvent(new Event('online')); });
  await act(async () => mock.timers.tick(30000));
  await settle();
  assert.equal(counter.calls, 1);
});

/** Three demos in page order, each with a load the test finishes by hand. */
function threeDemos() {
  const order: string[] = [];
  const finish = new Map<string, (scene: unknown) => void>();
  const fail = new Map<string, (error: Error) => void>();
  const loads = Object.fromEntries(['a', 'b', 'c'].map(id => [id, (() => {
    order.push(id);
    return new Promise((resolve, reject) => {
      finish.set(id, resolve);
      fail.set(id, reject);
    });
  }) as unknown as Load])) as Record<'a' | 'b' | 'c', Load>;
  function Page() {
    const a = useRef<HTMLDivElement>(null);
    const b = useRef<HTMLDivElement>(null);
    const c = useRef<HTMLDivElement>(null);
    useSceneNearView(a, loads.a as never);
    useSceneNearView(b, loads.b as never);
    useSceneNearView(c, loads.c as never);
    return h('div', null, h('div', { ref: a, 'data-id': 'a' }), h('div', { ref: b, 'data-id': 'b' }), h('div', { ref: c, 'data-id': 'c' }));
  }
  const share = (id: string, value: number) => act(async () => setShare(container.querySelector(`[data-id="${id}"]`) as Element, value));
  return { order, finish, fail, Page, share };
}

test('demos near the screen wait while the one on screen fetches its code, then load together', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 1);
  await page.share('b', 0.1);
  await page.share('c', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a'], 'the near demos wait');
  await act(async () => page.finish.get('a')?.({ id: 'a' }));
  await settle();
  assert.deepEqual(page.order, ['a', 'b', 'c'], 'both start as soon as the code on screen arrives');
});

test('a waiting demo scrolled onto the screen starts at once', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 1);
  await page.share('b', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a']);
  await page.share('a', 0);
  await page.share('b', 1);
  await settle();
  assert.deepEqual(page.order, ['a', 'b'], 'on screen, it no longer waits for the demo scrolled past');
});

test('a demo scrolled away mid-fetch stops holding the others', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 1);
  await page.share('b', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a']);
  await page.share('a', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a', 'b'], 'a is only near now, so b goes too');
});

test('a demo that started near and scrolls on screen mid-fetch holds the others', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a'], 'nothing on screen is fetching, so the near demo starts');
  await page.share('a', 1);
  await page.share('b', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a'], 'on screen now, a holds b back');
  await act(async () => page.finish.get('a')?.({ id: 'a' }));
  await settle();
  assert.deepEqual(page.order, ['a', 'b']);
});

test('a demo that leaves and comes back mid-fetch holds the others again', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 1);
  await page.share('a', 0.1);
  await page.share('a', 1);
  await page.share('b', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a'], 'back on screen, a holds b back');
  await act(async () => page.finish.get('a')?.({ id: 'a' }));
  await settle();
  assert.deepEqual(page.order, ['a', 'b']);
});

test('a failed fetch on screen lets the waiting demos go', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 1);
  await page.share('b', 0.1);
  await settle();
  assert.deepEqual(page.order, ['a']);
  await act(async () => page.fail.get('a')?.(new Error('offline')));
  await settle();
  assert.deepEqual(page.order, ['a', 'b']);
});

test('a demo far from the screen loads nothing', async () => {
  const page = threeDemos();
  await act(async () => root.render(h(page.Page)));
  await page.share('a', 1);
  await act(async () => page.finish.get('a')?.({ id: 'a' }));
  await settle();
  await act(async () => mock.timers.tick(5000));
  await settle();
  assert.deepEqual(page.order, ['a'], 'b and c never came near');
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

test('scenes retrying together share one request for a failed stylesheet', async () => {
  const { old, again } = failedStylesheet();
  const first = restoreFailedStylesheets('a');
  const second = restoreFailedStylesheets('b');
  for (let i = 0; i < 5; i++) await Promise.resolve();
  const link = again();
  assert.equal((document.head.append as unknown as { mock: { callCount: () => number } }).mock.callCount(), 1, 'one request, not one per scene');
  link.dispatchEvent(new Event('load'));
  assert.deepEqual(await Promise.all([first, second]), [true, true]);
  old.remove();
});

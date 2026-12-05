// The Music button shows the first song loading only on a slow connection: from
// the loadingDelay token after the press until the first sound (MusicControl).
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import './dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { useLoadingDelay } = await import('../src/behaviors/useLoadingDelay.ts');
const { MusicControlView } = await import('../src/MusicControl/MusicControl.tsx');

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;
let shown = false;

function Probe({ loading }: { loading: boolean }) {
  shown = useLoadingDelay(loading);
  return null;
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

const probe = (loading: boolean) => act(async () => root.render(h(Probe, { loading })));
const tick = (ms: number) => act(async () => mock.timers.tick(ms));

test('a song that starts within 350 ms never shows it loading', async () => {
  await probe(true);
  await tick(300);
  await probe(false);
  await tick(5000);
  assert.equal(shown, false);
});

test('a song still loading after 350 ms shows it until the first sound', async () => {
  await probe(true);
  await tick(349);
  assert.equal(shown, false);
  await tick(1);
  assert.equal(shown, true);
  await probe(false);
  assert.equal(shown, false, 'gone with the first sound, a pause or a failure');
});

test('a second press starts the wait over', async () => {
  await probe(true);
  await tick(200);
  await probe(false);
  await probe(true);
  await tick(200);
  assert.equal(shown, false);
  await tick(150);
  assert.equal(shown, true);
});

const view = (props: { on: boolean; loading?: boolean; place?: 'hero' | 'rail' }) =>
  act(async () => root.render(h(MusicControlView, { place: props.place ?? 'hero', on: props.on, lit: props.on, loading: props.loading, tooltips: true })));
const control = () => container.querySelector('.music-control') as HTMLElement;
const tip = () => container.querySelector('.tooltip')?.textContent;

test('loading, the arc runs and the tooltip says the song is loading, in both places', async () => {
  for (const place of ['hero', 'rail'] as const) {
    await view({ on: true, loading: true, place });
    assert.equal(control().hasAttribute('data-loading'), true, place);
    assert.ok(control().querySelector('.music-frame > .music-arc'), place);
    assert.equal(tip(), 'Loading song', place);
    assert.equal(container.querySelector('button')?.getAttribute('aria-label'), 'Music', 'the button keeps its name');
  }
});

test('playing or at rest, the tooltip is as before and the arc rests', async () => {
  await view({ on: true });
  assert.equal(control().hasAttribute('data-loading'), false);
  assert.equal(tip(), 'Pause');
  await view({ on: false });
  assert.equal(tip(), 'Play music');
});

// Three demos rendered with the real coordinator, playback hook and
// PlayerControls, so React's effect lifecycle runs as it does on the site.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { runFrames, setShare, setTabHidden } from './dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { PlaybackCoordinator } = await import('../src/demo/PlaybackCoordinator.tsx');
const { useCoordinatedPlayback } = await import('../src/demo/useCoordinatedPlayback.ts');
const { PlayerControls } = await import('../src/PlayerControls/PlayerControls.tsx');

const NAMES = ['A', 'B', 'C'];

function Player({ name }: { name: string }) {
  const playback = useCoordinatedPlayback({ duration: 60, staticTime: 5 });
  return h('div', { ref: playback.ref, 'data-demo': name, 'data-time': playback.time },
    h(PlayerControls, { playing: playback.playing, remaining: 1, onToggle: playback.toggle, label: name }),
  );
}

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;

const render = (names: string[]) => act(async () => root.render(
  h(PlaybackCoordinator, { limit: 2, children: names.map(name => h(Player, { key: name, name })) }),
));
const stage = (name: string) => {
  const element = container.querySelector(`[data-demo="${name}"]`);
  assert.ok(element, `demo ${name} is rendered`);
  return element;
};
const button = (name: string) => {
  const element = stage(name).querySelector('button');
  assert.ok(element, `demo ${name} has a toggle`);
  return element;
};
const press = (name: string) => act(async () => button(name).click());
const show = (name: string, share: number) => act(async () => setShare(stage(name), share));

/** Demos whose button offers Pause, and demos whose clock actually moves over a few frames. */
async function playing() {
  const names = NAMES.filter(name => container.querySelector(`[data-demo="${name}"]`));
  const before = names.map(name => stage(name).getAttribute('data-time'));
  await act(async () => runFrames(4));
  return {
    buttons: names.filter(name => button(name).getAttribute('aria-label') === `Pause ${name}`).join(''),
    clocks: names.filter((name, i) => stage(name).getAttribute('data-time') !== before[i]).join(''),
  };
}

async function showAll(names = NAMES) {
  await render(names);
  for (const name of names) await show(name, 1);
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  history.replaceState(null, '', '/');
});

test('three visible demos: the first two play, the third waits', async () => {
  await showAll();
  assert.deepEqual(await playing(), { buttons: 'AB', clocks: 'AB' });
});

test('one Play resumes a paused demo while two others play', async () => {
  await showAll();
  await press('A');
  assert.deepEqual(await playing(), { buttons: 'BC', clocks: 'BC' });
  await press('A');
  assert.deepEqual(await playing(), { buttons: 'AB', clocks: 'AB' });
});

test('one Play resumes a paused demo after it scrolls away and back', async () => {
  await showAll();
  await press('A');
  await show('A', 0);
  await show('A', 1);
  assert.deepEqual(await playing(), { buttons: 'BC', clocks: 'BC' }, 'the pause survives scrolling');
  await press('A');
  assert.deepEqual(await playing(), { buttons: 'AB', clocks: 'AB' });
});

test('at most two clocks run after any sequence of presses and visibility changes', async () => {
  await showAll();
  const steps: [string, () => Promise<void>][] = [
    ['Play C', () => press('C')], ['Play B', () => press('B')], ['Pause B', () => press('B')],
    ['Play A', () => press('A')], ['A leaves', () => show('A', 0)], ['Play B', () => press('B')],
    ['A returns', () => show('A', 1)], ['Pause C', () => press('C')], ['Play C', () => press('C')],
    ['Play A', () => press('A')], ['Pause A', () => press('A')], ['Play A', () => press('A')],
  ];
  for (const [step, run] of steps) {
    const pressedPlay = step.startsWith('Play') ? step.slice(-1) : null;
    const before = pressedPlay && button(pressedPlay).getAttribute('aria-label');
    await run();
    const now = await playing();
    assert.ok(now.clocks.length <= 2, `${step}: ${now.clocks} running`);
    assert.equal(now.buttons, now.clocks, `${step}: buttons say what runs`);
    if (pressedPlay && before === `Play ${pressedPlay}`) assert.ok(now.clocks.includes(pressedPlay), `${step}: the pressed demo plays`);
  }
});

test('offscreen and unmounted demos free their places; a hidden tab stops all', async () => {
  await showAll();
  await show('A', 0);
  assert.deepEqual(await playing(), { buttons: 'BC', clocks: 'BC' }, 'offscreen A frees its place');
  await show('A', 1);
  assert.deepEqual(await playing(), { buttons: 'BC', clocks: 'BC' }, 'A waits behind B and C');
  await render(['A', 'C']);
  assert.deepEqual(await playing(), { buttons: 'AC', clocks: 'AC' }, 'unmounting B frees its place');
  await act(async () => setTabHidden(true));
  assert.deepEqual(await playing(), { buttons: '', clocks: '' }, 'a hidden tab stops everything');
  await act(async () => setTabHidden(false));
  assert.deepEqual(await playing(), { buttons: 'AC', clocks: 'AC' });
});

test('reduced motion shows still frames until Play, then keeps the limit', async () => {
  history.replaceState(null, '', '/?motion=reduce');
  await showAll();
  assert.deepEqual(await playing(), { buttons: '', clocks: '' });
  await press('C');
  assert.deepEqual(await playing(), { buttons: 'C', clocks: 'C' });
  await press('B');
  assert.deepEqual(await playing(), { buttons: 'BC', clocks: 'BC' });
  await press('A');
  assert.deepEqual(await playing(), { buttons: 'AB', clocks: 'AB' });
});

test('early startTime counts down a single loop; only a late lead-in adds a full loop', async () => {
  let earlyRemaining = 0;
  let lateRemaining = 0;
  function Probe() {
    const early = useCoordinatedPlayback({ duration: 20, startTime: 0.3, staticTime: 0.3 });
    const late = useCoordinatedPlayback({ duration: 20, startTime: 17, staticTime: 17 });
    earlyRemaining = early.remaining;
    lateRemaining = late.remaining;
    return h('div', null, h('div', { ref: early.ref }), h('div', { ref: late.ref }));
  }
  await act(async () => root.render(h(PlaybackCoordinator, { limit: 2, children: h(Probe) })));
  assert.equal(Math.ceil(earlyRemaining), 20, 'early startTime counts down one loop, not double');
  assert.equal(Math.ceil(lateRemaining), 23, 'late lead-in counts down the lead-in plus one full loop');
});

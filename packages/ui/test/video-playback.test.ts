// Video clips when the browser refuses to play them, as an iPhone in Low Power
// Mode does with autoplay: the button never says Pause over a still clip, a
// refused clip gives its place to the next one, and a Play press tries again.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { setShare } from './dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { PlaybackCoordinator } = await import('../src/demo/PlaybackCoordinator.tsx');
const { VideoPlayback } = await import('../src/demo/VideoPlayback.tsx');

const NAMES = ['A', 'B', 'C'];

// Whether play() succeeds, per clip. Each video's paused state follows it, like a browser's.
let refuse = new Set<string>();
let failWith = 'NotAllowedError';
const realPlay = HTMLMediaElement.prototype.play;
const realPause = HTMLMediaElement.prototype.pause;
const pausedState = new WeakMap<HTMLMediaElement, boolean>();
const nameOf = (element: HTMLMediaElement) => element.getAttribute('src') ?? '';

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  refuse = new Set();
  failWith = 'NotAllowedError';
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', { configurable: true, get(this: HTMLMediaElement) { return pausedState.get(this) ?? true; } });
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    if (refuse.has(nameOf(this))) return Promise.reject(new DOMException('refused', failWith));
    pausedState.set(this, false);
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function (this: HTMLMediaElement) {
    pausedState.set(this, true);
  };
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  HTMLMediaElement.prototype.play = realPlay;
  HTMLMediaElement.prototype.pause = realPause;
});

const render = () => act(async () => root.render(
  h(PlaybackCoordinator, {
    limit: 2,
    children: NAMES.map(name => h('div', { key: name, 'data-clip': name }, h(VideoPlayback, { src: name, poster: `${name}.avif`, label: name, description: name }))),
  }),
));
const clip = (name: string) => {
  const element = container.querySelector(`[data-clip="${name}"]`);
  assert.ok(element, `clip ${name} is rendered`);
  return element;
};
const host = (name: string) => clip(name).querySelector('[data-player-host]') as Element;
const video = (name: string) => clip(name).querySelector('video') as HTMLVideoElement;
const button = (name: string) => clip(name).querySelector('button') as HTMLButtonElement;
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });

/** Clips whose button offers Pause, and clips actually playing. */
function state() {
  return {
    buttons: NAMES.filter(name => button(name).getAttribute('aria-label') === `Pause ${name}`).join(''),
    videos: NAMES.filter(name => !video(name).paused).join(''),
  };
}

async function showAll() {
  await render();
  for (const name of NAMES) await act(async () => setShare(host(name), 1));
  await settle();
}

test('clips that play: the first two, and their buttons say Pause', async () => {
  await showAll();
  assert.deepEqual(state(), { buttons: 'AB', videos: 'AB' });
});

test('a refused clip shows Play, and the next clip takes its place', async () => {
  refuse = new Set(['A']);
  await showAll();
  await settle();
  assert.deepEqual(state(), { buttons: 'BC', videos: 'BC' });
  assert.equal(button('A').getAttribute('aria-label'), 'Play A');
});

test('when every clip is refused, none claims to play', async () => {
  refuse = new Set(NAMES);
  await showAll();
  await settle();
  assert.deepEqual(state(), { buttons: '', videos: '' });
});

test('pressing Play on a refused clip tries again and plays it', async () => {
  refuse = new Set(['A']);
  await showAll();
  await settle();
  refuse = new Set();
  await act(async () => button('A').click());
  await settle();
  assert.equal(button('A').getAttribute('aria-label'), 'Pause A');
  assert.equal(video('A').paused, false);
  assert.equal(state().buttons.length, 2, 'still two at once');
});

test('a pause interrupting play() is not a refusal', async () => {
  refuse = new Set(['A']);
  failWith = 'AbortError';
  await showAll();
  await settle();
  assert.equal(button('A').getAttribute('aria-label'), 'Pause A');
});

test('a file that fails to load shows Play and frees its place', async () => {
  await showAll();
  await act(async () => { video('A').dispatchEvent(new Event('error')); });
  await settle();
  assert.equal(button('A').getAttribute('aria-label'), 'Play A');
  assert.deepEqual(state(), { buttons: 'BC', videos: 'BC' });
  assert.ok(clip('A').querySelector('img.video-playback-poster'), 'the poster covers its last frame');
  assert.equal(clip('B').querySelector('img.video-playback-poster'), null);
});

test('a refused clip that plays on a press drops its poster', async () => {
  refuse = new Set(['A']);
  await showAll();
  await settle();
  assert.ok(clip('A').querySelector('img.video-playback-poster'));
  refuse = new Set();
  await act(async () => button('A').click());
  await settle();
  assert.equal(clip('A').querySelector('img.video-playback-poster'), null);
});

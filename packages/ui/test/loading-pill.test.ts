// A demo's loading pill: it shows the time the player will open on, waits for
// the loading delay and for the demo's still, is no button, leaves when the
// scene plays or fails, and never spins for good before the page's code runs
// or with reduced motion. With no still showing, the frame breathes instead.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { setShare } from './dom.ts';

const { act, createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { openingRemaining, usePlayback } = await import('@portfolio/demo-engine/react');
const { DemoLoading, DemoPlayback, demoTiming, wholeSeconds } = await import('../src/demo/DemoPlayback.tsx');
const { HeroPlayback } = await import('../src/demo/HeroPlayback.tsx');
const { DisplaySettingsProvider, useDisplaySettings } = await import('../src/settings/DisplaySettings.tsx');

type Scene = Parameters<typeof demoTiming>[0];
type Load = Parameters<typeof DemoPlayback>[0]['load'];

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;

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

const tick = (ms: number) => act(async () => mock.timers.tick(ms));
const settle = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const pill = () => container.querySelector('.player-controls-loading');

test('the pill opens on the seconds the player will show', async () => {
  let remaining = 0;
  function Probe({ duration, startTime }: { duration: number; startTime: number }) {
    remaining = usePlayback({ duration, startTime, staticTime: 0, autoplay: false }).remaining;
    return null;
  }
  // From the start, partway in, and past halfway, where the first play adds a lead-in loop.
  for (const [duration, startTime] of [[12, 0], [12, 4], [12, 9.5]] as const) {
    await act(async () => root.render(h(Probe, { key: `${duration} ${startTime}`, duration, startTime })));
    assert.equal(openingRemaining(duration, startTime), remaining, `${duration} s from ${startTime} s`);
  }
  assert.equal(openingRemaining(12, 9.5), 14.5);
  assert.equal(wholeSeconds(14.5), 15);
  assert.equal(wholeSeconds(0.2), 1);
  assert.equal(wholeSeconds(12), 12);
});

test("a scene's timing holds its length, and its start and corner only when it sets them", () => {
  const scene = (more: object) => ({ script: { duration: 12 }, ...more }) as unknown as Scene;
  assert.deepEqual(demoTiming(scene({})), { duration: 12 });
  assert.deepEqual(demoTiming(scene({ startTime: 3, controlsCorner: 'top-left' })), { duration: 12, startTime: 3, corner: 'top-left' });
});

test('the pill is a picture, not a control', () => {
  const html = renderToStaticMarkup(h(DemoLoading, { phase: 'pending', seconds: 12, corner: 'top-right' }));
  const box = document.createElement('div');
  box.innerHTML = html;
  const shown = box.querySelector('.player-controls-loading') as HTMLElement;
  assert.ok(shown, 'the pill');
  assert.ok(box.querySelector('.demo-playback-loading[data-pending]'), 'and the breathing frame; the stylesheet shows one');
  assert.equal(shown.hasAttribute('data-over-still'), false);
  assert.equal(shown.getAttribute('aria-hidden'), 'true');
  assert.equal(shown.dataset.corner, 'top-right');
  assert.ok(shown.hasAttribute('data-pending'), 'prerendered pending, for the CSS delay');
  assert.equal(shown.textContent, '12s');
  assert.equal(box.querySelector('button, a, [tabindex]'), null);
  assert.ok(shown.querySelector('.player-controls-pill > .outline-arc'), 'the arc goes round the pill');
  assert.equal(shown.querySelector('svg'), null, 'no icon: a time alone says video');
  // Without a time, the frame breathes as before.
  const plain = renderToStaticMarkup(h(DemoLoading, { phase: 'on' }));
  assert.match(plain, /demo-playback-loading/);
  assert.doesNotMatch(plain, /player-controls/);
});

test('the stylesheet shows the pill only over a still, and never the breathing frame over one the page shipped', () => {
  const css = readFileSync(new URL('../src/demo/demo-playback.css', import.meta.url), 'utf8');
  assert.match(css, /\.demo-playback > \.player-controls-loading:not\(\[data-over-still\]\):not\(:has\(~ \.still-markup > \.still-frame\)\) \{ display: none; \}/);
  assert.match(css, /\.demo-playback-loading:has\(~ \.still-markup > \.still-frame\) \{ display: none; \}/);
});

test('the arc turns only with motion allowed, and the prerendered one stops after a minute', () => {
  const arc = readFileSync(new URL('../src/behaviors/outline-arc.css', import.meta.url), 'utf8');
  const allowed = /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/.exec(arc)?.[1] ?? '';
  assert.match(allowed, /animation-name: outline-arc-lap;/);
  assert.match(allowed, /animation-iteration-count: var\(--outline-arc-laps, infinite\);/);
  assert.doesNotMatch(arc.replace(allowed, ''), /animation(-name)?:\s*outline-arc-lap/, 'reduced motion gets a still outline');
  const css = readFileSync(new URL('../src/PlayerControls/player-controls.css', import.meta.url), 'utf8');
  assert.match(css, /\.player-controls-loading \.player-controls-pill \{[^}]*--outline-arc-lap: var\(--motion-duration-demoLoading\);/);
  assert.match(css, /\.player-controls-loading\[data-pending\] \.player-controls-pill \{ --outline-arc-laps: 40; \}/);
});

const files = { light: { small: '/s-l-s.avif', large: '/s-l-l.avif' }, dark: { small: '/s-d-s.avif', large: '/s-d-l.avif' } };
const frame = { shot: { rect: { x: 0, y: 0, width: 100, height: 75 }, scale: 1, pad: 0, align: { x: 0.5, y: 0.5 } }, crop: { x: 0, y: 0, width: 100, height: 75 } };
const still = { image: { motion: { ...frame, ...files }, reduced: { ...frame, ...files }, priority: true } };

async function show(load: Load, more: Partial<Parameters<typeof DemoPlayback>[0]> = {}) {
  await act(async () => root.render(h(DemoPlayback, { load, label: 'the example', placeholder: 'Example demo', timing: { duration: 12.4 }, ...more })));
  await act(async () => setShare(container.querySelector('.demo-playback') as Element, 1));
  await settle();
}

const stillArrives = () => act(async () => { container.querySelector('.demo-still img')?.dispatchEvent(new Event('load')); });
const breathing = () => container.querySelector('.demo-playback-loading');

test('a demo with nothing drawn breathes after the delay, and has no pill', async () => {
  await show(() => new Promise(() => {}));
  await tick(349);
  assert.equal(breathing(), null);
  await tick(1);
  assert.ok(breathing());
  assert.equal(breathing()?.hasAttribute('data-leaving'), false);
  assert.equal(pill(), null);
});

test('once its still is showing, the pill takes over from the breathing frame, with the time', async () => {
  await show(() => new Promise(() => {}), { still });
  await tick(350);
  assert.ok(breathing());
  assert.equal(breathing()?.hasAttribute('data-leaving'), false);
  assert.equal(pill()?.hasAttribute('data-over-still'), false, 'there, and hidden by the stylesheet until the still shows');
  await stillArrives();
  assert.ok(pill()?.hasAttribute('data-over-still'));
  assert.equal(pill()?.textContent, '13s');
  assert.ok(breathing()?.hasAttribute('data-leaving'));
});

test('a frozen figure has no time to show, so it breathes', async () => {
  await show(() => new Promise(() => {}), { frozen: true, still });
  await tick(350);
  assert.equal(pill(), null);
  assert.ok(breathing());
});

test('a failed load takes the pill away and leaves the still', async () => {
  await show(() => Promise.reject(new Error('offline')), { still });
  await stillArrives();
  await tick(350);
  assert.ok(pill()?.hasAttribute('data-over-still'), 'on while the second try waits');
  await tick(2000);
  await settle();
  assert.ok(pill()?.hasAttribute('data-leaving'));
  await tick(320);
  assert.equal(pill(), null);
  assert.equal(container.querySelector('.media-frame-placeholder'), null);
});

test('a failed load with nothing drawn stops breathing and shows the placeholder, as before', async () => {
  await show(() => Promise.reject(new Error('offline')));
  await tick(350);
  assert.ok(breathing(), 'on while the second try waits');
  await tick(2000);
  await settle();
  assert.ok(breathing()?.hasAttribute('data-leaving'));
  await tick(320);
  assert.equal(breathing(), null);
  assert.equal(container.querySelector('.media-frame-placeholder')?.textContent, 'Example demo');
});

test('a card whose image still stopped the breathing breathes again when the other theme hides the still', async () => {
  let toggleTheme = () => {};
  function ThemeSwitch() {
    toggleTheme = useDisplaySettings().toggleTheme;
    return null;
  }
  const card = () => container.querySelector('.hero-playback') as Element;
  const pending: Load = () => new Promise(() => {});
  await act(async () => root.render(h(DisplaySettingsProvider, null, h(ThemeSwitch), h(HeroPlayback, { load: pending, still }))));
  await act(async () => setShare(card(), 1));
  await settle();
  await tick(350);
  assert.ok(breathing(), 'nothing drawn, so it breathes');
  await stillArrives();
  await tick(320);
  assert.equal(breathing(), null, 'the still stopped it');
  await act(async () => toggleTheme());
  await tick(349);
  assert.equal(breathing(), null, 'nothing before the delay');
  await tick(1);
  assert.ok(breathing(), 'the still is hidden and the scene is still on its way');
  assert.equal(breathing()?.hasAttribute('data-leaving'), false);
  assert.equal(container.querySelector('.player-controls-loading'), null, 'no pill on a card');
});

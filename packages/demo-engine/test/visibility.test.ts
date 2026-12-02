import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextVisible, visibleShare } from '../src/core/visibility.ts';
import type { Rect } from '../src/core/math.ts';

const rect = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });

/** The visible part of an element inside a viewport at the origin. */
function onScreen(element: Rect, viewport: Rect): Rect {
  const x = Math.max(element.x, viewport.x);
  const y = Math.max(element.y, viewport.y);
  const right = Math.min(element.x + element.width, viewport.x + viewport.width);
  const bottom = Math.min(element.y + element.height, viewport.y + viewport.height);
  return rect(x, y, Math.max(0, right - x), Math.max(0, bottom - y));
}

const share = (element: Rect, viewport: Rect) => visibleShare(element, onScreen(element, viewport), viewport);

test('a card larger than the window counts as fully visible once it fills the window', () => {
  const viewport = rect(0, 0, 1280, 600);
  const card = rect(0, -100, 1344, 1008);
  // The plain intersection ratio tops out at 57% here, below the 65% start threshold.
  assert.ok((1280 * 600) / (1344 * 1008) < 0.65);
  assert.equal(share(card, viewport), 1);
  assert.equal(nextVisible(false, share(card, viewport)), true);
});

test('a card under a header in a short window still starts', () => {
  // The QA case: 1344 x 1008 in 1280 x 720, with the card's top 64px down.
  const viewport = rect(0, 0, 1280, 720);
  const card = rect(0, 64, 1344, 1008);
  assert.ok(share(card, viewport) >= 0.65);
});

test('a sliver of a large card pauses it', () => {
  const viewport = rect(0, 0, 1280, 720);
  const card = rect(0, 600, 1344, 1008);
  assert.equal(nextVisible(true, share(card, viewport)), false);
});

test('a card smaller than the window keeps the plain ratio', () => {
  const viewport = rect(0, 0, 1280, 800);
  const card = rect(0, 400, 896, 672);
  assert.equal(share(card, viewport), 400 / 672);
});

test('between the thresholds the current state holds, so scrolling near one edge does not flicker', () => {
  assert.equal(nextVisible(true, 0.5), true);
  assert.equal(nextVisible(false, 0.5), false);
  assert.equal(nextVisible(false, 0.65), true);
  assert.equal(nextVisible(true, 0.25), false);
});

test('an element with no size is not visible', () => {
  assert.equal(visibleShare(rect(0, 0, 0, 0), rect(0, 0, 0, 0), rect(0, 0, 1280, 720)), 0);
});

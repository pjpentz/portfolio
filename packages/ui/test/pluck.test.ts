import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runFrames } from './dom.ts';
import { createPluck } from '../src/HomeHero/pluck.ts';

/**
 * Two lines of three letters, 40 px tall, centered at y 10 and y 60. Happy DOM
 * lays nothing out, so each element reports the box a browser would.
 */
function headline() {
  const wrap = document.createElement('div');
  wrap.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
  for (const cy of [10, 60]) {
    const line = document.createElement('span');
    line.setAttribute('data-pluck-line', '');
    for (const x of [10, 30, 50]) {
      const letter = document.createElement('span');
      letter.setAttribute('data-pluck', '');
      letter.getBoundingClientRect = () => new DOMRect(x - 5, cy - 20, 10, 40);
      line.append(letter);
    }
    wrap.append(line);
  }
  document.body.append(wrap);
  return wrap;
}

test('a line already under the pointer stays silent, however many moves come before the first frame', () => {
  const plucks: number[] = [];
  const pluck = createPluck(headline(), () => true, line => plucks.push(line));
  pluck.move(10, 8);
  pluck.move(11, 8);
  pluck.move(12, 9);
  runFrames(4);
  assert.deepEqual(plucks, []);
  pluck.destroy();
});

test('moving into another line plucks it once', () => {
  const plucks: number[] = [];
  const pluck = createPluck(headline(), () => true, line => plucks.push(line));
  pluck.move(10, 8);
  runFrames(2);
  pluck.move(11, 30);
  runFrames(2);
  pluck.move(11, 58);
  runFrames(2);
  pluck.move(12, 58);
  runFrames(2);
  assert.deepEqual(plucks, [1]);
  pluck.destroy();
});

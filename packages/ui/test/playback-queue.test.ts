import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mayPlay, moveToFront, setWanting, type PlaybackQueue } from '../src/demo/playbackQueue.ts';

const LIMIT = 2;
const DEMOS = ['a', 'b', 'c'];
const playing = (queue: PlaybackQueue) => DEMOS.filter(id => mayPlay(queue, id, LIMIT));

test('three visible demos: the first two play, the third holds', () => {
  const queue = DEMOS.reduce<PlaybackQueue>((q, id) => setWanting(q, id, true), []);
  assert.deepEqual(playing(queue), ['a', 'b']);
});

test('Play takes a place inside the limit after any order of presses', () => {
  let queue = DEMOS.reduce<PlaybackQueue>((q, id) => setWanting(q, id, true), []);
  for (const press of ['c', 'b', 'a', 'c', 'c', 'a', 'b']) {
    queue = moveToFront(queue, press);
    assert.ok(mayPlay(queue, press, LIMIT), `${press} plays after its Play`);
    assert.ok(playing(queue).length <= LIMIT, `at most ${LIMIT} play after pressing ${press}`);
  }
});

test('Play on a paused demo brings it back at the front', () => {
  let queue = DEMOS.reduce<PlaybackQueue>((q, id) => setWanting(q, id, true), []);
  queue = setWanting(queue, 'a', false);
  assert.deepEqual(playing(queue), ['b', 'c']);
  queue = setWanting(moveToFront(queue, 'a'), 'a', true);
  assert.deepEqual(queue, ['a', 'b', 'c']);
  assert.deepEqual(playing(queue), ['a', 'b']);
});

test('a held demo plays once another stops wanting to', () => {
  let queue = DEMOS.reduce<PlaybackQueue>((q, id) => setWanting(q, id, true), []);
  queue = setWanting(queue, 'b', false);
  assert.deepEqual(playing(queue), ['a', 'c']);
});

test('a demo that is not waiting never counts as playing', () => {
  assert.equal(mayPlay([], 'a', LIMIT), false);
  assert.equal(mayPlay(['b'], 'a', LIMIT), false);
});

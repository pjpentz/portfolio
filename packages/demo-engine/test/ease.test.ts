import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cubicBezier, spring } from '../src/core/ease.ts';

test('a cubic-bezier curve starts at 0, ends at 1 and clamps outside them', () => {
  const ease = cubicBezier(0.16, 1, 0.3, 1);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(-0.5), 0);
  assert.equal(ease(1.5), 1);
});

test('a cubic-bezier curve matches the CSS curve it names', () => {
  // The control points of linear and of CSS's ease-in-out, sampled where the answer is known.
  assert.ok(Math.abs(cubicBezier(0.25, 0.25, 0.75, 0.75)(0.3) - 0.3) < 1e-4);
  assert.ok(Math.abs(cubicBezier(0.42, 0, 0.58, 1)(0.5) - 0.5) < 1e-4);
  // CSS ease (0.25, 0.1, 0.25, 1) is about 0.8024 at half time.
  assert.ok(Math.abs(cubicBezier(0.25, 0.1, 0.25, 1)(0.5) - 0.8024) < 1e-3);
});

test('a cubic-bezier curve never runs backwards', () => {
  const ease = cubicBezier(0.65, 0, 0.35, 1);
  let last = 0;
  for (let i = 1; i <= 200; i++) {
    const value = ease(i / 200);
    assert.ok(value >= last - 1e-9, `fell at ${i / 200}`);
    last = value;
  }
});

test('a spring starts at 0 and lands exactly at 1, with or without bounce', () => {
  for (const ease of [spring(), spring(7.8, 0.25)]) {
    assert.equal(ease(0), 0);
    assert.equal(ease(1), 1);
    assert.equal(ease(-1), 0);
    assert.equal(ease(2), 1);
  }
});

test('a critically damped spring never passes 1; a bouncy one overshoots a little and settles', () => {
  const steps = Array.from({ length: 401 }, (_, i) => i / 400);
  assert.ok(Math.max(...steps.map(spring(5.5))) <= 1 + 1e-9);
  const bouncy = spring(7.8, 0.25);
  const peak = Math.max(...steps.map(bouncy));
  assert.ok(peak > 1.01 && peak < 1.06, `peak ${peak}`);
  assert.ok(Math.abs(bouncy(0.95) - 1) < 0.01, 'settled by the end');
});

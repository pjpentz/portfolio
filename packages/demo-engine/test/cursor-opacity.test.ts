import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cursorShown } from '../src/core/cursor.ts';

test('the cursor fades in as the hand sets out and fades out after the last click', () => {
  const windows = [[1, 3]] as const;
  assert.equal(cursorShown(windows, 0.99), 0);
  assert.equal(cursorShown(windows, 1), 0);
  assert.ok(Math.abs(cursorShown(windows, 1.075, 0.15, 0.3) - 0.5) < 1e-9);
  assert.equal(cursorShown(windows, 1.15, 0.15, 0.3), 1);
  assert.equal(cursorShown(windows, 3, 0.15, 0.3), 1);
  assert.ok(Math.abs(cursorShown(windows, 3.15, 0.15, 0.3) - 0.5) < 1e-9);
  assert.equal(cursorShown(windows, 3.3, 0.15, 0.3), 0);
});

test('a stretch that ends at a keystroke hides the cursor at that instant', () => {
  const windows = [[1, 3, 'key']] as const;
  assert.equal(cursorShown(windows, 2.999999, 0.15, 0.3), 1);
  assert.equal(cursorShown(windows, 3, 0.15, 0.3), 0);
  assert.equal(cursorShown(windows, 3.075, 0.15, 0.3), 0);
});

test('the cursor comes back with the next stretch, not with the keystroke', () => {
  const windows = [[1, 3, 'key'], [5, 7, 'key']] as const;
  assert.equal(cursorShown(windows, 4.99, 0.15), 0);
  assert.ok(cursorShown(windows, 5.075, 0.15) > 0 && cursorShown(windows, 5.075, 0.15) < 1);
  assert.equal(cursorShown(windows, 5.15, 0.15), 1);
});

test('a zero-length fade is a cut, not a division by zero', () => {
  const windows = [[1, 3]] as const;
  for (const t of [0.5, 1, 2, 3, 3.5]) assert.ok(Number.isFinite(cursorShown(windows, t, 0, 0)), `finite at ${t}`);
  assert.equal(cursorShown(windows, 1, 0, 0), 1);
  assert.equal(cursorShown(windows, 2.999, 0, 0), 1);
  assert.equal(cursorShown(windows, 3, 0, 0), 0);
  assert.equal(cursorShown([[1, 3, 'key']], 3, 0, 0), 0);
});

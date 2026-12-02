import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOVER_LAG, HOVER_LEAD, hoverTracker, toggleAt } from '../src/core/hover.ts';
import { timeline } from '../src/core/timeline.ts';

test('a window is on from its start up to, not including, its end, and counts from each change', () => {
  const windows = [[1, 2], [4, 5]] as const;
  assert.deepEqual(toggleAt(windows, 0), { on: false, since: Infinity });
  assert.deepEqual(toggleAt(windows, 1), { on: true, since: 0 });
  assert.deepEqual(toggleAt(windows, 1.5), { on: true, since: 0.5 });
  assert.deepEqual(toggleAt(windows, 2), { on: false, since: 0 });
  assert.deepEqual(toggleAt(windows, 3), { on: false, since: 1 });
  assert.deepEqual(toggleAt(windows, 4.25), { on: true, since: 0.25 });
  assert.deepEqual(toggleAt(windows, 9), { on: false, since: 4 });
  assert.deepEqual(toggleAt([], 3), { on: false, since: Infinity });
});

test('hover follows the moves: on just before a move lands, off just after the next one starts', () => {
  const script = timeline()
    .move('a', { id: 'toA', duration: 1 })
    .wait(0.5)
    .move('b', { id: 'toB', duration: 0.5 })
    .wait(0.2)
    .move('a', { id: 'backToA', duration: 0.4 })
    .build();
  const hover = hoverTracker(script);
  // toA lands at 1; the next move starts at 1.5.
  assert.deepEqual(hover.windows('a'), [[1 - HOVER_LEAD, 1.5 + HOVER_LAG], [2.2 + 0.4 - HOVER_LEAD, Infinity]]);
  assert.equal(hover.at('a', 0.8).on, false);
  assert.equal(hover.at('a', 0.95).on, true);
  assert.ok(Math.abs(hover.at('a', 1.2).since - 0.3) < 1e-9);
  assert.equal(hover.at('a', 1.53).on, true);
  assert.equal(hover.at('a', 1.55).on, false);
  assert.deepEqual(hover.windows('b'), [[2 - HOVER_LEAD, 2.2 + HOVER_LAG]]);
  assert.deepEqual(hover.windows('nothing'), []);
});

test('a move shorter than the lead opens its window at its own start', () => {
  const script = timeline().wait(1).move('a', { duration: 0.05 }).build();
  assert.deepEqual(hoverTracker(script).windows('a'), [[1, Infinity]]);
});

test('lead and lag can be changed per tracker', () => {
  const script = timeline().move('a', { duration: 1 }).wait(1).move('b', { duration: 1 }).build();
  assert.deepEqual(hoverTracker(script, { lead: 0.25, lag: 0 }).windows('a'), [[0.75, 2]]);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { snapshotAt, type Layout, type TargetBox } from '../src/core/cursor.ts';
import { compactLayout, layoutDrift } from '../src/core/layout.ts';

const box = (x: number, y: number, extra: Partial<TargetBox> = {}): TargetBox => ({ rect: { x, y, width: 40, height: 20 }, layer: 0, ...extra });

const measured: Layout = [
  { t: 0, targets: { button: box(10, 10, { cursor: 'pointingHand' }) } },
  { t: 1, targets: { button: box(10, 10, { cursor: 'pointingHand' }) } },
  { t: 2, targets: { button: box(10.004, 10, { cursor: 'pointingHand' }), menu: box(10, 40, { layer: 1, modal: true }) } },
  { t: 3, targets: { button: box(10, 10, { cursor: 'pointingHand' }), menu: box(10, 40, { layer: 1, modal: true }) } },
  { t: 4, targets: { button: box(10.333333, 10, { cursor: 'pointingHand' }) } },
];

test('compacting drops repeated snapshots without changing what the cursor reads', () => {
  const compact = compactLayout(measured);
  assert.deepEqual(compact.map(s => s.t), [0, 2, 4]);
  // At every measured moment, compact and full agree to within the rounding.
  assert.equal(layoutDrift(compact, measured, 0.01).worst, null);
});

test('compacting rounds to a hundredth of a pixel and keeps cursor, layer and modal', () => {
  const compact = compactLayout(measured);
  assert.equal(snapshotAt(compact, 4).targets.button?.rect.x, 10.33);
  assert.equal(snapshotAt(compact, 2).targets.button?.rect.x, 10);
  assert.deepEqual(snapshotAt(compact, 2).targets.menu, { rect: { x: 10, y: 40, width: 40, height: 20 }, layer: 1, modal: true });
  assert.equal(snapshotAt(compact, 0).targets.button?.cursor, 'pointingHand');
});

test('a saved layout matches a fresh measurement that differs by subpixels only', () => {
  const drift = layoutDrift(compactLayout(measured), measured);
  assert.equal(drift.worst, null);
  assert.deepEqual(drift.changed, []);
});

test('a moved target makes the saved layout stale, with the largest move reported', () => {
  const moved = measured.map(s => s.t === 3 ? { t: 3, targets: { ...s.targets, menu: box(10, 52, { layer: 1, modal: true }) } } : s);
  const drift = layoutDrift(compactLayout(measured), moved);
  assert.deepEqual(drift.changed, ['menu']);
  assert.deepEqual(drift.worst, { target: 'menu', t: 3, px: 12 });
});

test('a target that appears, disappears or changes cursor is stale', () => {
  const extra = measured.map(s => ({ t: s.t, targets: { ...s.targets, note: box(0, 0) } }));
  assert.equal(layoutDrift(measured, extra).worst?.px, Infinity);
  const reshaped = measured.map(s => ({ t: s.t, targets: { ...s.targets, button: box(10, 10, { cursor: 'iBeam' }) } }));
  assert.equal(layoutDrift(measured, reshaped).worst?.target, 'button');
});

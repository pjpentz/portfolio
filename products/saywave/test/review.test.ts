// The Review window's selection toolbar follows the app's placement rule: above
// the selection, unless that would overlap the 38 px header, then below it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeSelectionToolbar } from '../src/review/selectionToolbarPlacement.ts';

const HEIGHT = 500;

test('a selection on the first lines sits too close to the header, so the toolbar goes below', () => {
  // First line of the document: the header (38) + editor padding (24 + 8) put its top at 70.
  const placed = placeSelectionToolbar({ left: 200, top: 70, width: 60, height: 20 }, HEIGHT);
  assert.deepEqual(placed, { x: 200 + 30 - 140, y: 70 + 20 + 10 });
});

test('with room for the toolbar and its 4 px margin under the header, it goes above', () => {
  // 42 + 40 + 10 = 92: the lowest top that still fits above.
  assert.equal(placeSelectionToolbar({ left: 300, top: 92, width: 80, height: 20 }, HEIGHT)?.y, 42);
  assert.equal(placeSelectionToolbar({ left: 300, top: 91.9, width: 80, height: 20 }, HEIGHT)?.y, 91.9 + 20 + 10);
});

test('the left edge is clamped to 10 px, and a zero-width selection hides the toolbar', () => {
  assert.equal(placeSelectionToolbar({ left: 20, top: 200, width: 40, height: 20 }, HEIGHT)?.x, 10);
  assert.equal(placeSelectionToolbar({ left: 20, top: 200, width: 0, height: 20 }, HEIGHT), null);
});

test('when neither side fits, it takes the best above, clamped under the header', () => {
  assert.deepEqual(placeSelectionToolbar({ left: 300, top: 60, width: 40, height: 400 }, 480), { x: 180, y: 42 });
});

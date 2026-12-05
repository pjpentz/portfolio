// When a coded still's place opens, and the camera shot it's framed by.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './dom.ts';

const { stillMoments, stillShot } = await import('../src/demo/StillStage.tsx');
type Scene = Parameters<typeof stillShot>[0];

const wide = { rect: { x: 0, y: 0, width: 800, height: 600 } };
const close = { rect: { x: 100, y: 100, width: 200, height: 150 }, scale: 2 };
/** A scene whose camera cuts to the close shot over 1 to 2 s. */
const scene = (more: Partial<Scene> = {}): Scene =>
  ({
    id: 'test',
    size: { width: 800, height: 600 },
    staticTime: 3,
    initialShot: 'wide',
    shots: { wide, close },
    script: { duration: 10, ofKind: (kind: string) => (kind === 'camera' ? [{ start: 1, end: 2, shot: 'close', ease: (p: number) => p }] : []) },
    ...more,
  }) as unknown as Scene;

test('a home card opens where a first play starts, a page\'s player at its start time or 0, reduced motion at the static moment', () => {
  assert.deepEqual(stillMoments(scene(), 'card'), { motion: 3, reduced: 3 });
  assert.deepEqual(stillMoments(scene(), 'page'), { motion: 0, reduced: 3 });
  assert.deepEqual(stillMoments(scene({ startTime: 5 }), 'card'), { motion: 5, reduced: 3 });
  assert.deepEqual(stillMoments(scene({ startTime: 5 }), 'page'), { motion: 5, reduced: 3 });
});

test('a frozen figure opens on its static moment everywhere', () => {
  assert.deepEqual(stillMoments(scene({ startTime: 5 }), 'page', true), { motion: 3, reduced: 3 });
});

test('a still is framed by the shot the camera rests on', () => {
  assert.deepEqual(stillShot(scene(), 0), wide);
  assert.deepEqual(stillShot(scene(), 5), close);
});

test('a still can\'t be framed while the camera moves, over an overlay, or by a shot that changes with the card', () => {
  assert.throws(() => stillShot(scene(), 1.5), /moving/);
  assert.throws(() => stillShot(scene({ Overlay: () => null }), 0), /overlay/);
  const bySize = scene({ shots: (stage: { width: number }) => ({ wide: stage.width < 500 ? close : wide, close }) });
  assert.throws(() => stillShot(bySize, 0), /changes with the card/);
  const sameAtEverySize = scene({ shots: () => ({ wide, close }) });
  assert.deepEqual(stillShot(sameAtEverySize, 0), wide);
});

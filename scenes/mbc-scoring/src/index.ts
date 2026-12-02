import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { script, shots, SPOTS, WORLD } from './script.ts';
import { World } from './World.tsx';

export const mbcScoring: SceneDefinition = {
  id: 'mbc-scoring',
  title: 'Provided automatic scoring & interpretation details',
  description: 'SimplePractice demonstration: a client’s PHQ-9 opens from their chart already scored, 13 out of 27, Moderate, with an interpretation, a scoring guide, and each answer’s change since the last result and since baseline. The clinician adds a note, which lands at the top of the result.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { point: SPOTS.rest },
  staticTime: 3.4,
  className: 'mbc-scoring',
  World,
};

export { script, shots } from './script.ts';

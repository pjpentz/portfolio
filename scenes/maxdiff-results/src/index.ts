import '@portfolio/demo-engine/look.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const maxdiffResults: SceneDefinition = {
  id: 'maxdiff-results',
  title: 'Results',
  description:
    'The summary export in a spreadsheet: 16 metrics ranked by utility score, from 122 completed surveys, each metric shown 366 times. Client retention/churn rate leads at 52.7, then Average weekly completed sessions at 29.0 and No-show and cancellation rate at 20.2. Total denied claims (−37.4) and First-pass claim acceptance rate (−48.1) come last.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'sheet',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: STATIC_TIME,
  staticTime: STATIC_TIME,
  className: 'mdr-scene',
  World,
};

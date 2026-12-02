import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { OVERVIEW_TAB, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const mbcProgress: SceneDefinition = {
  id: 'mbc-progress',
  title: 'Designed progress tracking to be visible across measures',
  description: 'SimplePractice demonstration: from a client’s chart, the Measures tab draws the GAD-7 and ASRS-v1.1 trends since baseline; following the GAD-7 line shows each check-in’s score, and the ASRS legend focuses one part of the measure at a time.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { target: 'tab:overview', anchor: OVERVIEW_TAB },
  staticTime: 6.2,
  className: 'mbc-progress',
  World,
};

export { script, shots } from './script.ts';

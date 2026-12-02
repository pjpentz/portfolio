import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const gummygrabCapture: SceneDefinition = {
  id: 'gummygrab-capture',
  title: 'Made browser capture easier',
  description: 'GummyGrab demonstration: a Home section is added, width 1440 and a note are set, Include URL is checked, and Visible captures the page, which downloads a PNG.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  initialShot: 'close',
  // The first play starts on the whole window and pushes in as the popup opens.
  startTime: script.time('downloadsSettle.end'),
  cursorStart: { target: 'extension' },
  layout,
  staticTime: 11.3,
  className: 'gg-capture',
  World,
};

export { script, shots } from './script.ts';

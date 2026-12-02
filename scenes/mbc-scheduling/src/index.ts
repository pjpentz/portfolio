import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const mbcScheduling: SceneDefinition = {
  id: 'mbc-scheduling',
  title: 'Integrated scheduling into the existing share flow',
  description: 'SimplePractice demonstration: from a client’s chart, the share flow schedules a PHQ-9 to go out before every appointment, reviews it, and confirms PHQ-9 is scheduled.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { point: REST },
  staticTime: 5.8,
  className: 'mbc-scheduling',
  World,
};

export { script, shots } from './script.ts';

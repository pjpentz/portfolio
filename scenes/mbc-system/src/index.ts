import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { PARK, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const mbcSystem: SceneDefinition = {
  id: 'mbc-system',
  title: 'Designed a modular system for scale and nuance',
  description: 'SimplePractice demonstration: the pointer checks each C-SSRS risk level, then one score card becomes each measure in turn, C-SSRS, PHQ-9, AUDIT, PCL-5, then the GAD-7 and ASRS-v1.1 trend charts, growing as each one’s scoring needs more, and the whole library unfolds out of it, the five score cards and both charts.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'cssrs',
  // Resting under C-SSRS's Low dot, where the loop's push in leaves it.
  cursorStart: { target: 'risk:0', anchor: PARK },
  // Reduced motion shows the library, every card at rest.
  staticTime: script.time('library') - 0.5,
  className: 'mbc-system',
  World,
};

export { script, shots } from './script.ts';

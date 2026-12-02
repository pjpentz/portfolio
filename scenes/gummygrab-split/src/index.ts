import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const gummygrabSplit: SceneDefinition = {
  id: 'gummygrab-split',
  title: 'Preserved image quality of long screenshots',
  description:
    'GummyGrab demonstration: Split long shot is checked and a full page captures v0.app at 320 wide in five pieces. The pieces are dragged from Finder into Figma beside a GoFullPage capture of the same page, the GummyGrab plugin restacks them into one shot, and a zoom shows GummyGrab sharp and GoFullPage blurred.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  initialShot: 'close',
  cursorStart: { target: 'extension' },
  layout,
  staticTime: 15.5,
  className: 'gg-split',
  World,
};

export { script, shots } from './script.ts';

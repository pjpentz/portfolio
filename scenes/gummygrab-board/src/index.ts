import '@fontsource-variable/inter';
import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { cursors } from './cursors.ts';
import { layout } from './layout.ts';
import { GRAB, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const gummygrabBoard: SceneDefinition = {
  id: 'gummygrab-board',
  title: 'Turned local files into Figma boards',
  description: 'GummyGrab demonstration: 24 downloaded screenshot and URL files are dragged from Finder into Figma, selected, and organized by the GummyGrab plugin into Home, Pricing and Agents sections with a URL link under each screenshot.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  initialShot: 'wide',
  cursorStart: { target: 'grabFile', anchor: GRAB },
  cursors,
  layout,
  staticTime: 9.8,
  className: 'gg-board',
  World,
};

export { script, shots } from './script.ts';

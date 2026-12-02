import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { HOME, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const sprThemingGrid: SceneDefinition = {
  id: 'spr-theming-grid',
  title: 'Explored UI theming (system cut)',
  description: 'SimplePractice redesign concept demonstration: the client list pulls back into a grid of every color and navigation style, the whole grid turns to dark mode in one sweep, and the camera returns to the screen it started on.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'home',
  // No pointer in this cut: nothing is clicked, the camera tells it.
  hideCursor: true,
  cursorStart: { point: { x: HOME.x + HOME.width / 2, y: HOME.y + HOME.height / 2 } },
  staticTime: 5.0,
  className: 'spr-theming-grid',
  World,
};

export { script, shots } from './script.ts';

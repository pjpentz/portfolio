import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

export const sprTheming: SceneDefinition = {
  id: 'spr-theming',
  title: 'Explored UI theming',
  description: 'SimplePractice redesign concept demonstration: from the avatar, Appearance takes the navigation from white all the way to full color and back to light gray, then Sky and Lavender each recolor the whole app, all on the client list.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { point: REST },
  staticTime: 13.2,
  className: 'spr-theming',
  World,
};

export { script, shots } from './script.ts';

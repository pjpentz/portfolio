import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { cursorOpacity, REST, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

const description = 'SimplePractice redesign concept demonstration: the rebrand’s butterfly on a field of Sun yellow flies into the redesigned app and lands as its logo, the app opens out to the whole window and Mason’s client profile arrives as his measures chart draws, then the pointer goes back to the client list and on to Inbox.';

/** The site's video. Patrick picked the butterfly flying in on October 7, over a straight move and the first version. */
export const sprBranding: SceneDefinition = {
  id: 'spr-branding',
  title: 'Applied the new branding to the product',
  description,
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { point: REST },
  cursorOpacity: t => cursorOpacity(script, t),
  staticTime: 6.6,
  className: 'spr-branding',
  World,
};

export { script, shots } from './script.ts';

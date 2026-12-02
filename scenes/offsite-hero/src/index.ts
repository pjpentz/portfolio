import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { CENTER, REST_TIME, REST_WINDOWS, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteHero: SceneDefinition = {
  id: 'offsite-hero',
  title: 'Analytics offsite',
  description:
    'The cover of the Denver offsite trip guide: Denver offsite, Nov 16 to 19, four day cards with Tuesday tagged Today, and an illustration of Denver. In turn, the balloon lifts, the train pulls out and the next rolls in as a butterfly hops off and back on, the clock tower rings, a building’s lights switch, and the first snow falls.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  // No cursor targets in use: the cover plays by itself. Saved so visitors' browsers don't measure.
  layout,
  initialShot: 'cover',
  cursorStart: { point: CENTER },
  hideCursor: true,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  restWindows: REST_WINDOWS,
  className: 'oh-scene',
  World,
};

export { REST_TIME, REST_WINDOWS, script, shots } from './script.ts';

import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, WORLD, cursorOpacity, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteEggs: SceneDefinition = {
  id: 'offsite-eggs',
  title: 'Offsite trip guide: Easter eggs',
  description:
    'The cover of the Denver offsite trip guide, tapped one Easter egg at a time. The balloon lifts, the train pulls out and the next rolls in as a butterfly hops off and back on, a building’s lights come on, and the clock tower rings. Close on the bear on the roof, three taps: he ducks, waves, and catches a snowflake as the first snow falls. Then the sun is tapped and sets, the sky turns to night with the moon, stars and city lights, and a tap on the moon brings the morning back.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'cover',
  // On the sun, where the loop's last tap leaves the hand.
  cursorStart: { target: 'sun', anchor: { x: 0.5, y: 0.5 } },
  cursorOpacity,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  className: 'oe-scene',
  World,
};

export { REST_TIME, script, shots } from './script.ts';

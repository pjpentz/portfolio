import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, WORLD, cursorOpacity, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteGuide: SceneDefinition = {
  id: 'offsite-guide',
  title: 'Offsite trip guide on a phone',
  description:
    'The Denver offsite trip guide on a phone. A tap on Tuesday’s day card scrolls to Tuesday: the WeWork Tabor Center with walking and driving directions, then the schedule, where the 2:15 pm hands-on session is tagged Now. Then the page scrolls back up to the cover.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'phone',
  cursorStart: { target: 'rest' },
  cursorOpacity,
  staticTime: script.time('toNow.end') + 0.5,
  startTime: REST_TIME,
  className: 'og-scene',
  World,
};

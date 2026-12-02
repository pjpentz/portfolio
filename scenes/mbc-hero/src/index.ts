import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { CENTER, REST_TIME, REST_WINDOWS, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const mbcHero: SceneDefinition = {
  id: 'mbc-hero',
  title: 'Measurement-based care',
  description:
    'Measurement-based care in SimplePractice: an AUDIT score card shows four results in turn. Each change opens with a quick press of the card, then the gauge sweeps to the new score and risk zone, and the three domain bars follow one after another.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  // No cursor targets: the card is decorative. Saved so visitors' browsers don't measure.
  layout,
  initialShot: 'card',
  cursorStart: { point: CENTER },
  hideCursor: true,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  restWindows: REST_WINDOWS,
  className: 'mh-scene',
  World,
};

export { REST_TIME, REST_WINDOWS, script, shots } from './script.ts';

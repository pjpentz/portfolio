import '@portfolio/demo-engine/look.css';
import '@portfolio/demo-kit';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, REST_WINDOWS, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteSimHero: SceneDefinition = {
  id: 'offsite-sim-hero',
  title: 'AI practice simulator',
  description:
    'The Claude desktop app reading two simulated therapy practices in turn. Each owner asks about their business, and Claude answers from the practice’s records: a new clinician would add less than you’d expect, then a billing problem, not a demand problem.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'app',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  restWindows: REST_WINDOWS,
  className: 'osh-scene',
  World,
};

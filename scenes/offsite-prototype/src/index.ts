import '@portfolio/demo-engine/look.css';
import '@portfolio/demo-kit';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, WORLD, cursorOpacity, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsitePrototype: SceneDefinition = {
  id: 'offsite-prototype',
  title: 'Prototype with a simulated practice',
  description:
    'A simulated therapy practice, Plaza Bridge Counseling, as a folder of records in Finder. Quick Look opens its claims, where one payer denies every claim, then its bank statement, where on October 1 payroll, rent and the owner’s draw leave $4,528. The folder opens as a project in the Claude desktop app, and the owner pastes: “We’re fuller than ever and I nearly missed payroll last month. I think we need more clients.” Claude reads the same files and answers: the records point to a billing problem, not a demand problem, with a chart of insurance sessions never billed.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { target: 'rest' },
  cursorOpacity,
  staticTime: script.time('next.end') + 0.5,
  startTime: REST_TIME,
  className: 'op-scene',
  World,
};

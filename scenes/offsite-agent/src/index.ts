import '@portfolio/demo-engine/look.css';
import '@portfolio/demo-kit';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, WORLD, cursorOpacity, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteAgent: SceneDefinition = {
  id: 'offsite-agent',
  title: 'A practice an agent can read',
  description:
    'A made-up therapy practice’s records, scheduling, books, bank, payroll and documents, gather into one folder, Plaza Bridge Counseling. The folder opens as a project in the Claude desktop app, and the owner pastes: “We’re fuller than ever and I nearly missed payroll last month. I think we need more clients.” Claude reads the records and answers: the records point to a billing problem, not a demand problem, with its sources and a chart of insurance sessions never billed.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  // The hidden cursor starts and ends on its resting spot, so the loop seam is still.
  cursorStart: { target: 'rest' },
  cursorOpacity,
  staticTime: script.time('next.end') + 0.5,
  startTime: REST_TIME,
  className: 'oa-scene',
  World,
};

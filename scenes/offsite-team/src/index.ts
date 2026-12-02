import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteTeam: SceneDefinition = {
  id: 'offsite-team',
  title: 'Some of what the team built',
  description:
    'Two pages pairs built in the workshop, recreated. On the left, a forecast of whether the practice can afford a rent increase once billing is fixed: yes in the base and upside cases, not in the downside, with cash in the bank by month to December 2027. On the right, a visual explainer that asks whether a practice is in crisis: income looks flat because the owner filled a gap, as the senior clinician went from about 24 sessions a week to about 18.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'board',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: STATIC_TIME,
  staticTime: STATIC_TIME,
  className: 'otb-scene',
  World,
};

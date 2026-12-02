import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteBuild: SceneDefinition = {
  id: 'offsite-build',
  title: 'How I built the simulation',
  description:
    'A small FigJam board of how the simulated practices were built. Patrick, with Claude Opus, gathered the demo account’s reports, the Help Center and every metric’s definition. Claude Fable 5.2, the planner, designed three practices, each hiding a problem, and ran the build. Claude Opus 5.5, the builder, made about four years of records for each and tested that they agree, with Codex reviewing at milestones and a way back to the planner when stuck. Another model, the tester, used each practice as a workshop group would. The result: three simulated practices, ready for the workshop.',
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
  className: 'obd-scene',
  World,
};

import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const chartBuilderCharts: SceneDefinition = {
  id: 'chart-builder-charts',
  title: 'Charts it made',
  description:
    'Four chart cards the chart builder made: Clients seen as a donut, 76% new, and Avg weekly completed appointments by clinician. Below, cancellations and no shows stack by month under a 10% goal, and Income tracks November against its $112,000 goal.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'grid',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: STATIC_TIME,
  staticTime: STATIC_TIME,
  className: 'cbc-scene',
  World,
};

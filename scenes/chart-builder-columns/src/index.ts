import '@portfolio/demo-engine/look.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const chartBuilderColumns: SceneDefinition = {
  id: 'chart-builder-columns',
  title: 'Setting up the data',
  description:
    'The chart builder’s Configure data wizard on Column config, step 3 of 5. Avg weekly completed appointments is calculated as Total completed appointments divided by Total weeks, beside a preview of the result for 2024, 2025 and 2026.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wizard',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: STATIC_TIME,
  staticTime: STATIC_TIME,
  className: 'cbs-scene',
  World,
};

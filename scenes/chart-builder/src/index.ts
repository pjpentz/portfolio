import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { WORLD, script, shots } from './script.ts';
import { cursorOpacity } from './state.ts';
import { World } from './World.tsx';

export const chartBuilder: SceneDefinition = {
  id: 'chart-builder',
  title: 'Building a chart from a pasted row',
  description:
    'The chart builder’s Configure data wizard, where one header row and one data row are pasted as CSV. Generate views opens the Appointment volume report with a bar chart by month, then Configure Chart switches it to Line Chart.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'window',
  cursorStart: { target: 'rest' },
  cursorOpacity,
  staticTime: script.time('apply.end') + 2,
  className: 'cbv-scene',
  World,
};

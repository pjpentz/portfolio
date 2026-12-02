import '@portfolio/demo-engine/look.css';
import './scene.css';
import './old-calendar.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { CENTER, REST_TIME, REST_WINDOWS, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const sprHero: SceneDefinition = {
  id: 'spr-hero',
  title: 'Explored a redesign concept of SimplePractice',
  description: 'SimplePractice before and after: a compare line sweeps across the calendar, replacing a real screenshot of the current product, with its blue sidebar and crowded top bar, with the redesign’s two-tier navigation and calmer week view, which assembles behind the line, its sidebar, then its toolbar and grid, then the week’s appointments. Each pass shows a different week.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  // No cursor moves: nothing aims at a target. Saved so visitors' browsers don't measure.
  layout,
  initialShot: 'wide',
  cursorStart: { point: CENTER },
  hideCursor: true,
  staticTime: REST_TIME,
  restWindows: REST_WINDOWS,
  className: 'spr-hero',
  World,
};

export { REST_TIME, REST_WINDOWS, script, shots } from './script.ts';

import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { CENTER, REST_TIME, REST_WINDOWS, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const saywaveHero: SceneDefinition = {
  id: 'saywave-hero',
  title: 'Saywave',
  description:
    'Saywave, a dictation app for the Mac: its recording pill takes four short dictations, each drawn by a different visualizer, Classic, Braid, Stitches and Pixel. After each one the recording turns into that style’s loader and the pill leaves.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  // No cursor targets: the pill is decorative. Saved so visitors' browsers don't measure.
  layout,
  initialShot: 'pill',
  cursorStart: { point: CENTER },
  hideCursor: true,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  restWindows: REST_WINDOWS,
  className: 'sh-scene',
  World,
};

export { REST_TIME, REST_WINDOWS, script, shots } from './script.ts';

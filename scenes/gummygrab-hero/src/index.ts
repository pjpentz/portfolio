import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, REST_WINDOWS, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const gummygrabHero: SceneDefinition = {
  id: 'gummygrab-hero',
  title: 'GummyGrab',
  description:
    'GummyGrab, a Chrome extension that captures web pages for Figma: its popup sets up three captures, each for a different board. Each time a section is picked, a width or a note is typed, a setting or two is switched, and a full-page or visible capture is taken.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  // Saved so visitors' browsers don't measure.
  layout,
  initialShot: 'popup',
  // The hand is never drawn. Its moves still drive the popup's hover and pressed states.
  cursorStart: { target: 'extension' },
  hideCursor: true,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  restWindows: REST_WINDOWS,
  className: 'ggh-scene',
  World,
};

export { REST_TIME, REST_WINDOWS, script, shots } from './script.ts';

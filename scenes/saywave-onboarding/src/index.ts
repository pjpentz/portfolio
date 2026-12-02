import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';
import { cursorOpacity } from './state.ts';

export const saywaveOnboarding: SceneDefinition = {
  id: 'saywave-onboarding',
  title: 'Setup to first dictation',
  description:
    'Saywave demonstration: the setup window opens on its intro, grows, and moves through Speech to text, an on-device model install, the microphone, text insertion and a first dictation that lands in the practice field with "That’s it".',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  initialShot: 'window',
  layout,
  cursorStart: { target: 'desk' },
  cursorOpacity,
  // The result on the Try screen: "That's it" with the dictated sentence in the field.
  staticTime: script.time('typing.end') + 1,
  className: 'so-scene',
  World,
};

export { script, shots } from './script.ts';

import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';
import { cursorOpacity } from './state.ts';

export const saywaveVisualizers: SceneDefinition = {
  id: 'saywave-visualizers',
  title: 'Created different recording visualizations',
  description:
    'Saywave demonstration: the collapsed dictation pill listens, then is expanded, and Appearance previews the Stitches, Braid and Pixel visualizers. Pixel in Ink & Cobalt is chosen and prints the voice with a pixel character. Recording stops, Pixel turns into its loader, and the dictated sentence, lightly cleaned up by the Polish transform, is pasted into a text field.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'open',
  cursorStart: { target: 'desktop' },
  cursorOpacity,
  // Appearance open, Pixel picked in Ink & Cobalt: the four styles side by side.
  staticTime: script.time('pickCobalt.end') + 0.3,
  className: 'sv-scene',
  World,
};

export { script, shots } from './script.ts';

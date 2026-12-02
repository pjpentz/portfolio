import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';
import { cursorOpacity } from './state.ts';

export const saywaveTransform: SceneDefinition = {
  id: 'saywave-transform',
  title: 'Automated text transformation into apps using an API',
  description:
    'Saywave demonstration in Slack: a dictation pill records a loose, lowercase line, shown as a caption under a short conversation. The Stop & insert shortcut turns the recording into a loader while the text is cleaned up, then the tidied message is pasted into the Slack composer, unsent, beside the dimmed caption.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { target: 'pane', anchor: REST },
  cursorOpacity,
  // The payoff: the clean message beside the dimmed caption, once the dim has settled.
  staticTime: script.time('paste') + 0.6,
  className: 'sx-scene',
  World,
};

export { script, shots } from './script.ts';

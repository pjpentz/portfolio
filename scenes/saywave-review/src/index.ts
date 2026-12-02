import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';
import { cursorOpacity } from './state.ts';

export const saywaveReview: SceneDefinition = {
  id: 'saywave-review',
  title: 'Built a text pad for reviewing and editing text',
  description:
    'Saywave demonstration: dictating a new email on the collapsed Stitches pill, then stopping with the Stop & review shortcut. The meter turns into its loader and the Review window opens with the transcript. The product\'s name, misheard as "say wave", is fixed and Friday becomes Thursday. Copy, then the edited text is pasted into the email, unsent.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { target: 'mail.body', anchor: REST },
  cursorOpacity,
  // The edited text pasted into Mail, unsent.
  staticTime: script.time('paste') + 0.5,
  className: 'sr-scene',
  World,
};

export { script, shots } from './script.ts';

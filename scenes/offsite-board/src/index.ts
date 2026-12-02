import '@fontsource-variable/inter';
import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, STATIC_TIME, WORLD, cursorOpacity, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteBoard: SceneDefinition = {
  id: 'offsite-board',
  title: 'Hands-on AI workshop',
  description:
    'The workshop’s FigJam board. Its intro: this afternoon you’ll play the owner of a therapy practice and talk to an AI that can read all of its records, then the plan in two rounds. In one group’s section, the owner’s prompt, a sticky, and their feedback typed in: it gives the answer first, with numbers from the records, but it did not ask for the information it needed. A cover is dragged off the practice’s story: it didn’t need more clients, it wasn’t getting paid for work it had already done. Then every group’s takeaways appear on the wall.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'about',
  cursorStart: { target: 'rest' },
  cursorOpacity,
  staticTime: STATIC_TIME,
  startTime: REST_TIME,
  className: 'ob-scene',
  World,
};

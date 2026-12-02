import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { ASIDE, script, shots, WORLD } from './script.ts';
import { World } from './World.tsx';

const description = 'SimplePractice redesign concept demonstration: choosing Inbox in the icon rail glides the highlight down from Calendar while the Inbox sidebar and page rise in, and the rail’s red total turns quiet while the sidebar lists gray counts. Then Tasks is switched on in the More menu, slides into the rail and is dragged up under Calendar.';

/** Patrick picked the wide opening on October 7, over the first version's fixed crop on the nav. */
export const sprNavigation: SceneDefinition = {
  id: 'spr-navigation',
  title: 'Personalized two-tier navigation',
  description,
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'wide',
  cursorStart: { point: ASIDE },
  staticTime: 10.6,
  className: 'spr-navigation',
  World,
};

export { script, shots } from './script.ts';

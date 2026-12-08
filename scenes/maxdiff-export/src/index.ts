import '@portfolio/demo-engine/look.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const maxdiffExport: SceneDefinition = {
  id: 'maxdiff-export',
  title: 'Exporting the results',
  description:
    'A Terminal window after npm run export-data. The script found 122 completed surveys and 1,464 task responses, then wrote three CSV files: the raw responses, the respondents and the summary of utility scores. Top priority: Client retention/churn rate, utility 52.7. Lowest: First-pass claim acceptance rate, utility −48.1.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'window',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: STATIC_TIME,
  staticTime: STATIC_TIME,
  className: 'mdx-scene',
  World,
};

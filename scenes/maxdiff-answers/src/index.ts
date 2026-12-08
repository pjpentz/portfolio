import '@portfolio/demo-engine/look.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { STATIC_TIME, WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const maxdiffAnswers: SceneDefinition = {
  id: 'maxdiff-answers',
  title: 'Individual answers',
  description:
    'The raw export in a spreadsheet, one row per question answered: session ID, block, question number, the four metrics shown, and the ones picked as most and least important. The first twelve rows are one respondent’s whole survey, starting with Client retention/churn rate as most important and Total denied claims as least.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'sheet',
  cursorStart: { point: { x: WORLD.width / 2, y: WORLD.height / 2 } },
  hideCursor: true,
  startTime: STATIC_TIME,
  staticTime: STATIC_TIME,
  className: 'mda-scene',
  World,
};

import '@portfolio/demo-engine/look.css';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { WORLD, script, shots } from './script.ts';
import { World } from './World.tsx';

export const maxdiffSurvey: SceneDefinition = {
  id: 'maxdiff-survey',
  title: 'Taking the MaxDiff survey',
  description:
    'The MaxDiff survey as a customer took it. The welcome card reads “Help shape the Analytics features in SimplePractice”, with an estimated time of 10 minutes. Start survey opens question 1 of 12: of four metrics, which is most and least important to you? Client retention/churn rate is picked as most important and Total denied claims as least, the way one real respondent answered. Next brings up question 2.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'welcome',
  cursorStart: { target: 'rest' },
  staticTime: script.time('advance') - 0.05,
  className: 'mds-scene',
  World,
};

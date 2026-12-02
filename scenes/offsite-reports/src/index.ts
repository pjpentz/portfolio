import '@portfolio/demo-engine/look.css';
import '@portfolio/demo-kit';
import './scene.css';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { layout } from './layout.ts';
import { REST_TIME, WORLD, cursorOpacity, script, shots } from './script.ts';
import { World } from './World.tsx';

export const offsiteReports: SceneDefinition = {
  id: 'offsite-reports',
  title: 'AI practice simulator: a simulated practice’s reports, in Claude',
  description:
    'The viewer for Plaza Bridge Counseling, a simulated therapy practice, close up. It starts on Financial performance, where this month’s income is $6,191 behind its goal, with Insurance open in the viewer’s sidebar. The owner opens Outstanding claims, with more than $100,000 unbilled, then Unpaid insurance appointments, where every session since June 29 shows Not filed. The camera pulls back: the viewer is open in the Claude desktop app’s preview pane, beside the chat. The owner asks Claude: “We’re busier than ever, but income is behind this month. What’s going on?” Claude answers that insurance claims stopped going out after June: 555 sessions never filed, about $80,800, and insurance payments down from about $20,000 a month to $3,000 in August. Back in on the viewer, a click on Financial performance starts it again.',
  size: { width: 896, height: 672 },
  world: WORLD,
  script,
  shots,
  layout,
  initialShot: 'viewer',
  // On Financial performance in the viewer's sidebar, where the loop's last click leaves the hand.
  cursorStart: { target: 'nav:financial', anchor: { x: 0.3, y: 0.5 } },
  cursorOpacity,
  startTime: REST_TIME,
  staticTime: REST_TIME,
  className: 'orv-scene',
  World,
};

export { REST_TIME, script, shots } from './script.ts';

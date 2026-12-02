import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';
import { PASSES } from './data.ts';

// World units are real UI pixels: the Claude desktop app at true size on a
// 4:3 card, 1000 × 750.
export const WORLD = { width: 1000, height: 750 };
export const CLAUDE: Rect = { x: 40, y: 35, width: 920, height: 680 };

/** The order the practices take their turns: Plaza Bridge last, so the loop ends on the answer it opens with. */
export const ORDER = [1, 0] as const;

/** Each practice's turn, in seconds: the answer starts streaming ANSWER after the turn opens, at CPS characters a second. */
export const PASS = { MESSAGE: 0, STEPS: 0.5, ANSWER: 1.0, CPS: 110, CHART: 0.8, HOLD: 2.6, CLEAR: 0.4 } as const;

/** A practice's answer as one stream: the headline, then each finding. */
export const answerParts = (practice: number) => {
  const p = PASSES[practice];
  return p ? [p.headline, ...p.findings.map(f => f.text)] : [];
};

/**
 * Directed, with no recording (November 30, 2026): the simulator's hero. The
 * Claude desktop app cycles through the three simulated practices: each
 * owner's question appears, Claude reads the records and answers, and the
 * next practice takes its place. No cursor, no camera moves, a little
 * different each pass. Plaza Bridge goes last, so the seam is inside its finished answer.
 */
function build() {
  let t = timeline().wait(1.2);
  ORDER.forEach((practice, k) => {
    t = t.span(`clear${k}`, PASS.CLEAR).span(`pass${k}`, PASS.ANSWER).type('answerText', answerParts(practice).join(''), { id: `answer${k}`, cps: PASS.CPS });
    // The chart draws in after the last word, then the answer holds.
    if (PASSES[practice]?.chart) t = t.wait(0.1).span(`chart${k}`, PASS.CHART);
    t = t.label(`done${k}`).wait(PASS.HOLD);
  });
  return t.build();
}
export const script = build();

export const REST_TIME = 0.6;
export const REST_WINDOWS: readonly (readonly [number, number])[] = [
  [0, script.time('clear0')],
  ...ORDER.map((_, k) => [script.time(`done${k}`), k === ORDER.length - 1 ? script.duration : script.time(`clear${k + 1}`)] as const),
];

export const shots: Shots = {
  // More card around the window, so it sits smaller on the page (Patrick, November 30): about 85% at 896.
  app: { rect: { x: CLAUDE.x - 80, y: CLAUDE.y - 65, width: CLAUDE.width + 160, height: CLAUDE.height + 130 } },
};

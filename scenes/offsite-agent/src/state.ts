import { clamp01, cubicBezier, mix, type Point } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { FINDINGS, QUESTION, STEPS, UNBILLED } from './data.ts';
import { ANSWER_PARTS, FOLDER_AT, RECORDS_AT, script } from './script.ts';

const standard = cubicBezier(...motionTokens.easing.standard.value);
const enter = cubicBezier(...motionTokens.easing.enter.value);
const since = (id: string, t: number) => t - script.time(id);
const after = (id: string, t: number) => t >= script.time(`${id}.end`);

export type Record = { at: Point; scale: number; opacity: number };

/** The records flying into the folder, one after another, then back in place for the loop. */
export function recordsAt(t: number): Record[] {
  const g = since('gather', t);
  const back = clamp01(since('again', t) / 0.6);
  return RECORDS_AT.map((home, i) => {
    const p = standard(clamp01((g - i * 0.18) / 0.75));
    if (back > 0) return { at: home, scale: 1, opacity: enter(back) };
    // Into the folder's body, above its name, fading as it goes in.
    return { at: { x: mix(home.x, FOLDER_AT.x, p), y: mix(home.y, FOLDER_AT.y - 40, p) }, scale: mix(1, 0.3, p), opacity: p > 0.6 ? (1 - p) / 0.4 : 1 };
  });
}

/** The folder: it takes the records in, then hands over to the app. */
export function folderAt(t: number) {
  const g = since('gather', t);
  // A small bump as each record lands: it lands as it fades into the folder, about 0.62 s into its flight.
  const bump = (x: number) => (x >= 0 && x <= 0.18 ? Math.sin((Math.PI * x) / 0.18) : 0);
  const pulse = Math.max(0, ...RECORDS_AT.map((_, i) => bump(g - (i * 0.18 + 0.62))));
  const open = standard(clamp01(since('open', t) / 0.6));
  const back = enter(clamp01(since('again', t) / 0.6));
  const gone = open > 0 && back === 0;
  return { pulse, opacity: gone ? 1 - open : back > 0 ? back : 1, scale: gone ? mix(1, 0.92, open) : 1 };
}

/** The app window rising in, and fading out at the loop. */
export function windowAt(t: number) {
  const open = enter(clamp01(since('open', t) / 0.6));
  const reset = standard(clamp01(since('reset', t) / 0.6));
  return { opacity: open * (1 - reset), rise: (1 - open) * 12 };
}

/** The composer: empty, focused, then holding the pasted line until it's sent. */
export function composerAt(t: number) {
  const focused = t >= script.time('focus') && !after('send', t);
  const pasted = t >= script.time('paste') && !after('send', t);
  return { focused, text: pasted ? QUESTION : '', caretSince: script.time('paste') };
}

/** The owner's message, once sent, rising into the transcript. */
export function messageAt(t: number) {
  const p = enter(clamp01((t - script.time('send.end')) / 0.3));
  return { shown: p > 0, opacity: p, rise: (1 - p) * 8 };
}

/** The agent's steps, one every half second, each pending until the next starts, then folded into one line as the answer begins. */
export function stepsAt(t: number) {
  const s = since('steps', t);
  const folded = t >= script.time('stream');
  return { folded, steps: STEPS.map((step, i) => ({ ...step, shown: s >= i * 0.5, done: s >= (i + 1) * 0.5, opacity: enter(clamp01((s - i * 0.5) / 0.2)) })) };
}

/** The answer streaming in, as Claude streams it: the engine's typing, split back into the headline and each finding with its sources. */
export function answerAt(t: number) {
  const started = t >= script.time('stream');
  let shown = started ? script.text('stream', t).length : 0;
  const parts = ANSWER_PARTS.map(p => { const part = p.slice(0, Math.max(0, shown)); shown -= p.length; return part; });
  const [headline = '', ...findings] = parts;
  return {
    started,
    headline,
    findings: FINDINGS.map((f, i) => ({ text: findings[i] ?? '', sources: (findings[i] ?? '').length === f.text.length ? f.sources : [] })),
  };
}

/** The chart's bars growing in, left to right, as a charting library draws them on load. */
export function chartAt(t: number) {
  const s = since('chart', t);
  const max = Math.max(...UNBILLED.map(b => b.value));
  return {
    shown: s >= 0,
    max,
    opacity: enter(clamp01(s / 0.25)),
    bars: UNBILLED.map((b, i) => ({ ...b, share: (b.value / max) * standard(clamp01((s - i * 0.06) / 0.5)) })),
  };
}

export function nextAt(t: number) {
  return { text: t >= script.time('next') ? script.text('next', t) : '' };
}

/** Claude shows Stop while it works, from the send until the answer is done. */
export const working = (t: number) => t >= script.time('send.end') && t < script.time('next.end');

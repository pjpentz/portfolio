import { caretVisible, clamp01, cubicBezier } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { ANSWER, ANSWER_PARTS, QUESTION } from './data.ts';
import { script } from './script.ts';

const enter = cubicBezier(...motionTokens.easing.enter.value);
const since = (id: string, t: number) => t - script.time(id);
const after = (id: string, t: number) => t >= script.time(`${id}.end`);

export type Page = 'financial' | 'claims' | 'unpaid';

/** The viewer's page. Each click acts on mouse up; the last one brings back Financial performance, where the loop starts. */
export function viewerAt(t: number): Page {
  if (after('toFinancial', t)) return 'financial';
  return after('openUnpaid', t) ? 'unpaid' : after('openClaims', t) ? 'claims' : 'financial';
}

/** Whether the conversation is there: from sending until the camera is back in on the viewer, which clears it out of view. */
export const chatShown = (t: number) => t >= script.time('send.end') && t < script.time('back.end');

export function composerAt(t: number) {
  const focused = t >= script.time('focus') && !after('send', t);
  const pasted = t >= script.time('paste') && !after('send', t);
  const working = after('send', t) && !after('stream', t);
  return { text: pasted ? QUESTION : '', placeholder: 'Reply to Claude…', focused, caret: focused && caretVisible(t, script.time('paste')), working };
}

/** The conversation: the owner's message, Claude's steps, and the answer streaming in. */
export function chatAt(t: number) {
  const m = enter(clamp01(since('send.end', t) / 0.3));
  const steps = enter(clamp01(since('steps', t) / 0.3));
  let shown = t >= script.time('stream') ? script.text('stream', t).length : 0;
  const parts = ANSWER_PARTS.map(p => { const part = p.slice(0, Math.max(0, shown)); shown -= p.length; return part; });
  const [headline = '', ...findings] = parts;
  return {
    message: chatShown(t) ? { opacity: m, rise: (1 - m) * 8 } : null,
    steps: chatShown(t) && t >= script.time('steps') ? steps : 0,
    answer: chatShown(t) && headline ? { headline, label: ANSWER.label, findings: ANSWER.findings.map((_, i) => ({ text: findings[i] ?? '' })) } : null,
  };
}

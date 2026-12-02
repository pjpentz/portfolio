import { caretVisible, clamp01, cubicBezier } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { ANSWER_PARTS, CHART, FINDINGS, QUESTION, STEPS } from './data.ts';
import { script } from './script.ts';

const standard = cubicBezier(...motionTokens.easing.standard.value);
const enter = cubicBezier(...motionTokens.easing.enter.value);
const since = (id: string, t: number) => t - script.time(id);
const after = (id: string, t: number) => t >= script.time(`${id}.end`);

/** Which Finder row is selected: a click selects it, and it stays until the next one or the loop. */
export function selectedRow(t: number): 'claims' | 'bank' | null {
  if (t >= script.time('open')) return null;
  if (t >= script.time('pickBank')) return 'bank';
  if (t >= script.time('pickClaims')) return 'claims';
  return null;
}

/** Quick Look: which file it shows and how far it has opened (it scales up from 96% as macOS does). */
export function quickLookAt(t: number): { file: 'claims' | 'bank'; open: number } | null {
  const show = (on: string, off: string, file: 'claims' | 'bank') => {
    // Open from its key until 0.15 s after the closing key, while it animates shut.
    if (t < script.time(on) || t >= script.time(off) + 0.15) return null;
    const opening = enter(clamp01(since(on, t) / 0.22));
    const closing = clamp01((t - script.time(off)) / 0.15);
    return { file, open: t >= script.time(off) ? 1 - closing : opening };
  };
  return show('qlClaims', 'qlClaimsOff', 'claims') ?? show('qlBank', 'qlBankOff', 'bank');
}

/** Finder hands over to Claude, and comes back at the loop. */
export function windowsAt(t: number) {
  const open = enter(clamp01(since('open', t) / 0.6));
  const reset = standard(clamp01(since('reset', t) / 0.6));
  const again = enter(clamp01(since('again', t) / 0.6));
  const finder = t < script.time('open') ? 1 : t < script.time('again') ? 1 - open : again;
  return { claude: open * (1 - reset), claudeRise: (1 - open) * 12, finder };
}

export function composerAt(t: number) {
  const focused = t >= script.time('focus') && !after('send', t);
  const pasted = t >= script.time('paste') && !after('send', t);
  const working = t >= script.time('send.end') && t < script.time('next.end');
  return { text: pasted ? QUESTION : '', placeholder: 'Reply to Claude…', focused, caret: focused && caretVisible(t, script.time('paste')), working };
}

export function messageAt(t: number) {
  const p = enter(clamp01((t - script.time('send.end')) / 0.3));
  return { shown: p > 0, opacity: p, rise: (1 - p) * 8 };
}

export function stepsAt(t: number) {
  const s = since('steps', t);
  return {
    shown: s >= 0,
    folded: t >= script.time('stream'),
    steps: STEPS.map((step, i) => ({ ...step, shown: s >= i * 0.5, done: s >= (i + 1) * 0.5, opacity: enter(clamp01((s - i * 0.5) / 0.2)) })),
  };
}

/** The answer streaming in through the engine's typing, split back into its headline and findings. */
export function answerAt(t: number) {
  const started = t >= script.time('stream');
  let shown = started ? script.text('stream', t).length : 0;
  const parts = ANSWER_PARTS.map(p => { const part = p.slice(0, Math.max(0, shown)); shown -= p.length; return part; });
  const [headline = '', ...findings] = parts;
  return { started, headline, findings: FINDINGS.map((_, i) => ({ text: findings[i] ?? '' })) };
}

/** The chart fading in, its bars growing left to right as a charting library draws them. */
export function chartAt(t: number) {
  const s = since('chart', t);
  const max = Math.max(...CHART.bars.map(b => b.value));
  return {
    shown: s >= 0,
    opacity: enter(clamp01(s / 0.25)),
    chart: { ...CHART, max, bars: CHART.bars.map((b, i) => ({ ...b, emphasis: b.value === max, share: (b.value / max) * standard(clamp01((s - i * 0.06) / 0.5)) })) },
  };
}

export const nextAt = (t: number) => (t >= script.time('next') ? script.text('next', t) : '');

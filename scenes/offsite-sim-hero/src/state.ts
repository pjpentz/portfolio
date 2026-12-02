import { clamp01, cubicBezier } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { PASSES, type Pass } from './data.ts';
import { answerParts, ORDER, PASS, script } from './script.ts';

const standard = cubicBezier(...motionTokens.easing.standard.value);
const enter = cubicBezier(...motionTokens.easing.enter.value);
/** How many turns the loop takes: one per practice in ORDER, not every practice in the data. */
const N = ORDER.length;

/**
 * Which practice is on screen and how far its turn has come. The loop opens
 * and ends on Plaza Bridge's finished answer.
 */
export function turnAt(t: number) {
  let k = -1;
  for (let j = 0; j < N; j++) if (t >= script.time(`clear${j}`)) k = j;
  const last = ORDER[N - 1] ?? 0;
  // Before the first clear: Plaza Bridge's finished answer, as the loop ends.
  if (k < 0) return { pass: PASSES[last] as Pass, index: last, since: Infinity, fade: 1 };
  const clear = clamp01((t - script.time(`clear${k}`)) / PASS.CLEAR);
  const since = t - script.time(`pass${k}`);
  if (since < 0) {
    const before = ORDER[(k + N - 1) % N] ?? last;
    return { pass: PASSES[before] as Pass, index: before, since: Infinity, fade: 1 - standard(clear) };
  }
  const now = ORDER[k] ?? last;
  return { pass: PASSES[now] as Pass, index: now, since, fade: 1 };
}

export function transcriptAt(t: number) {
  const { pass, index, since, fade } = turnAt(t);
  const message = enter(clamp01((since - PASS.MESSAGE) / 0.3));
  const steps = enter(clamp01((since - PASS.STEPS) / 0.3));
  const k = ORDER.indexOf(index as (typeof ORDER)[number]);
  // The answer streams through the turn's type() step; before the turn, it's already whole.
  let shown = since === Infinity ? Infinity : t >= script.time(`answer${k}`) ? script.text(`answer${k}`, t).length : 0;
  const [headline = '', ...findings] = answerParts(index).map(p => { const s = p.slice(0, Math.max(0, shown)); shown -= p.length; return s; });
  const chartSince = since === Infinity ? Infinity : pass.chart ? t - script.time(`chart${k}`) : -1;
  const max = pass.chart ? Math.max(...pass.chart.bars.map(b => b.value)) : 1;
  return {
    pass, index, fade,
    message, steps,
    headline,
    findings: pass.findings.map((_, i) => ({ text: findings[i] ?? '' })),
    chart: pass.chart && chartSince >= 0 ? {
      opacity: enter(clamp01(chartSince / 0.25)),
      chart: { ...pass.chart, max, bars: pass.chart.bars.map((b, k) => ({ ...b, emphasis: b.value === max, share: (b.value / max) * standard(clamp01((chartSince - k * 0.06) / 0.5)) })) },
    } : null,
  };
}

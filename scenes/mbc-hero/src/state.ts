import { clamp01, cubicBezier, mix, smooth } from '@portfolio/demo-engine';
import { auditZones, mixTone, type ScoreGaugeProps, type ScoreSummary, type SubscaleRow, type Tone } from '@portfolio/ui-simplepractice';
import { motionTokens } from '@portfolio/tokens';
import { CHANGE, CHANGES, gaugeSeconds, PRESS, RESULTS, script } from './script.ts';

/** The site's curve for a change between two resting states, as the MBC videos change a value. */
const standard = cubicBezier(...motionTokens.easing.standard.value);

/** Progress through a window of a 0..1 change. */
const win = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));

/** The way back leaves fast and settles long, the site's curve for things arriving. */
const enter = cubicBezier(...motionTokens.easing.enter.value);

const resultAt = (i: number): ScoreSummary => {
  const result = RESULTS[((i % RESULTS.length) + RESULTS.length) % RESULTS.length];
  if (!result?.gauge || !result.subscales) throw new Error('Each AUDIT result needs a gauge and subscales');
  return result;
};

/** The zones' tones, low to high. */
const SCALE: readonly Tone[] = auditZones.map(zone => zone.tone);

/**
 * A tone partway to another: the old one until it starts, the new one once it
 * lands, and between them a color that passes through the tones of the zones
 * between, so mint to wine runs through lemon and amber rather than olive.
 */
function toneAt(from: Tone, to: Tone, p: number): { tone: Tone; color?: string } {
  if (p <= 0) return { tone: from };
  if (p >= 1) return { tone: to };
  const i = SCALE.indexOf(from);
  const j = SCALE.indexOf(to);
  if (i < 0 || j < 0) return { tone: to, color: mixTone(from, to, p) };
  const at = mix(i, j, p);
  const step = Math.min(Math.floor(at), SCALE.length - 2);
  const low = SCALE[step] ?? from;
  const high = SCALE[step + 1] ?? to;
  return { tone: to, color: mixTone(low, high, at - step) };
}

/** The latest change to have started at t, or -1 before the first. */
function latestChange(t: number) {
  let latest = -1;
  for (let i = 0; i < CHANGES; i++) if (t >= script.time(`change${i}`)) latest = i;
  return latest;
}

/** The press over a change's start: 0 at rest, 1 at the bottom. */
function pressAt(since: number) {
  if (since < 0) return 0;
  if (since < PRESS.DOWN) return smooth(since / PRESS.DOWN);
  return 1 - enter(clamp01((since - PRESS.DOWN) / PRESS.UP));
}

/** The card at a moment: the result it's becoming, its parts as drawn, and its scale. The zone label is the text that's swapping. */
export type CardState = {
  summary: ScoreSummary;
  gauge: Omit<ScoreGaugeProps, 'label' | 'className' | 'style'> & { label: { from: string; to: string; p: number } };
  subscales: SubscaleRow[];
  scale: number;
};

/**
 * The score card at time t. A change opens with a press, and the new result
 * comes in on the release, top to bottom: the gauge sweeps to the new score as
 * the number counts, its color passing through the tones between, and the zone
 * swaps as the old label rises away and the new one rises in. Then each bar
 * follows the one above it, filling and counting to its new score.
 */
export function cardAt(t: number): CardState {
  const latest = latestChange(t);
  const from = resultAt(Math.max(0, latest));
  const to = resultAt(latest < 0 ? 0 : latest + 1);
  const since = latest < 0 ? Infinity : t - script.time(`change${latest}`);
  const a = from.gauge;
  const b = to.gauge;
  if (!a || !b) throw new Error('Each AUDIT result needs a gauge');
  const v = standard(clamp01((since - CHANGE.GAUGE_AT) / gaugeSeconds(from, to)));
  const arc = toneAt(a.tone, b.tone, v);
  const subscales: SubscaleRow[] = (to.subscales ?? []).map((row, i) => {
    const old = from.subscales?.[i] ?? row;
    const raw = clamp01((since - CHANGE.ROWS - i * CHANGE.ROW_STEP) / CHANGE.ROW);
    const r = standard(raw);
    return { ...row, score: mix(old.score, row.score, r), ...toneAt(old.tone, row.tone, r) };
  });
  return {
    summary: to,
    gauge: {
      value: mix(a.score, b.score, v),
      share: mix(a.score / a.max, b.score / b.max, v),
      tone: arc.color ? { color: arc.color } : arc.tone,
      max: b.max,
      // The zone follows the number, so the new one has arrived as the count nears it.
      label: { from: a.label, to: b.label, p: win(v, 0.1, 0.75) },
    },
    subscales,
    scale: 1 - PRESS.DEPTH * pressAt(since),
  };
}

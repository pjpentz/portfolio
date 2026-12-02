import { cameraEase, cursorEase, linear, type Ease } from './ease.ts';
import { clamp01, type Point } from './math.ts';

/**
 * Where a step starts. Omit it to append the step to the main sequence.
 *  - number: absolute seconds
 *  - 'label', 'stepId', 'stepId.end', optionally with an offset: 'visible.end+0.2'
 *  - '<' start of the previous step, '>' end of the previous step: '<+0.1'
 *  - '+0.3' / '-0.3': relative to the current end of the main sequence
 * Steps placed with `at` run alongside the sequence and do not move it forward.
 */
export type At = number | string;

type Common = { id: string; start: number; end: number };
export type MoveStep = Common & { kind: 'move'; target: string; ease: Ease; arc: number; anchor?: Point };
/** start is mouse down, end is mouse up. Product state changes on mouse up. */
export type ClickStep = Common & { kind: 'click'; target: string };
/** keys holds the absolute time of each character. */
export type TypeStep = Common & { kind: 'type'; target: string; text: string; keys: number[] };
export type KeyStep = Common & { kind: 'key'; key: string };
export type CameraStep = Common & { kind: 'camera'; shot: string; ease: Ease };
/** A named interval (or instant) for scene-specific motion: resizes, toasts, fades. */
export type SpanStep = Common & { kind: 'span' };
export type Step = MoveStep | ClickStep | TypeStep | KeyStep | CameraStep | SpanStep;
export type StepKind = Step['kind'];

type Placement = { at?: At; id?: string };

export class Timeline {
  private steps: Step[] = [];
  private labels = new Map<string, number>();
  private playhead = 0;
  private last?: Step;
  private lastTarget?: string;

  /** Names the current point in the main sequence (or `at`). */
  label(name: string, at?: At) {
    this.labels.set(name, at === undefined ? this.playhead : this.resolve(at));
    return this;
  }

  /** Holds the main sequence. Reading pauses, dwell before a click, etc. */
  wait(seconds: number) {
    this.playhead += seconds;
    return this;
  }

  /** Cursor travels to a [data-target] element. Arc bends the path; positive bows left of travel. */
  move(target: string, options: Placement & { duration?: number; ease?: Ease; arc?: number; anchor?: Point } = {}) {
    this.lastTarget = target;
    return this.add({ kind: 'move', target, ease: options.ease ?? cursorEase, arc: options.arc ?? 0.04, anchor: options.anchor }, options.duration ?? 0.6, options, `move:${target}`);
  }

  /** Mouse down, then mouse up after `press` seconds. Defaults to the last move target. */
  click(target = this.lastTarget, options: Placement & { press?: number } = {}) {
    if (!target) throw new Error('click() needs a target or a preceding move()');
    return this.add({ kind: 'click', target }, options.press ?? 0.07, options, `click:${target}`);
  }

  /**
   * Types text into a target. Rhythm comes from `keys` (offsets in seconds from the
   * first key, e.g. copied from a reference recording) or an even `cps`.
   */
  type(target: string, text: string, options: Placement & { cps?: number; keys?: number[] } = {}) {
    const chars = [...text];
    const offsets = options.keys ?? chars.map((_, i) => i / (options.cps ?? 9));
    if (offsets.length !== chars.length) throw new Error(`type("${text}") needs ${chars.length} key offsets`);
    const start = options.at === undefined ? this.playhead : this.resolve(options.at);
    const duration = offsets.at(-1) ?? 0;
    return this.add({ kind: 'type', target, text, keys: offsets.map(o => start + o) }, duration, { ...options, at: options.at }, `type:${target}`);
  }

  /** A single keypress such as Enter. Instant. */
  key(key: string, options: Placement = {}) {
    return this.add({ kind: 'key', key }, 0, options, `key:${key}`);
  }

  /** Camera moves to a named shot. Usually placed with `at` so it runs alongside the cursor. */
  camera(shot: string, options: Placement & { duration?: number; ease?: Ease } = {}) {
    return this.add({ kind: 'camera', shot, ease: options.ease ?? cameraEase }, options.duration ?? 1, options, `camera:${shot}`);
  }

  /** A named interval for scene state. Query it with script.progress(id, t). */
  span(id: string, duration: number, options: { at?: At } = {}) {
    return this.add({ kind: 'span' }, duration, { ...options, id }, id);
  }

  build(options: { duration?: number } = {}) {
    const end = Math.max(this.playhead, ...this.steps.map(s => s.end));
    return new Script([...this.steps].sort((a, b) => a.start - b.start), Object.fromEntries(this.labels), options.duration ?? end);
  }

  private add<S extends Omit<Step, keyof Common>>(step: S, duration: number, placement: Placement, fallbackId: string) {
    const start = placement.at === undefined ? this.playhead : this.resolve(placement.at);
    const id = placement.id ?? this.uniqueId(fallbackId);
    if (this.steps.some(s => s.id === id)) throw new Error(`Duplicate step id "${id}"`);
    const full = { ...step, id, start, end: start + duration } as Step;
    this.steps.push(full);
    this.last = full;
    if (placement.at === undefined) this.playhead = full.end;
    return this;
  }

  private uniqueId(base: string) {
    if (!this.steps.some(s => s.id === base)) return base;
    let n = 2;
    while (this.steps.some(s => s.id === `${base}#${n}`)) n++;
    return `${base}#${n}`;
  }

  private resolve(at: At): number {
    if (typeof at === 'number') return at;
    const match = /^(.*?)([+-]\d*\.?\d+)?$/.exec(at);
    const base = match?.[1] ?? '';
    const offset = Number(match?.[2] ?? 0);
    if (base === '') return this.playhead + offset;
    if (base === '<' || base === '>') {
      if (!this.last) throw new Error(`"${at}" needs a previous step`);
      return (base === '<' ? this.last.start : this.last.end) + offset;
    }
    return timeOf(base, this.labels, this.steps) + offset;
  }
}

function timeOf(ref: string, labels: Map<string, number> | Record<string, number>, steps: Step[]): number {
  const label = labels instanceof Map ? labels.get(ref) : labels[ref];
  if (label !== undefined) return label;
  const [id, edge] = ref.endsWith('.end') ? [ref.slice(0, -4), 'end'] : ref.endsWith('.start') ? [ref.slice(0, -6), 'start'] : [ref, 'start'];
  const step = steps.find(s => s.id === id);
  if (!step) throw new Error(`Unknown label or step "${ref}"`);
  return edge === 'end' ? step.end : step.start;
}

export const timeline = () => new Timeline();

/** The built, read-only timeline. Every query is a pure function of time. */
export class Script {
  readonly steps: readonly Step[];
  readonly labels: Readonly<Record<string, number>>;
  readonly duration: number;

  constructor(steps: Step[], labels: Record<string, number>, duration: number) {
    this.steps = steps;
    this.labels = labels;
    this.duration = duration;
  }

  get(id: string): Step {
    const step = this.steps.find(s => s.id === id);
    if (!step) throw new Error(`Unknown step "${id}"`);
    return step;
  }

  /** Seconds for a label, 'stepId' (its start) or 'stepId.end'. */
  time(ref: string) {
    return timeOf(ref, this.labels, this.steps as Step[]);
  }

  /** True once a step has finished (a click has released) or a label has passed. */
  done(ref: string, t: number) {
    if (ref in this.labels) return t >= (this.labels[ref] ?? Infinity);
    return t >= this.get(ref).end;
  }

  started(ref: string, t: number) {
    if (ref in this.labels) return t >= (this.labels[ref] ?? Infinity);
    return t >= this.get(ref).start;
  }

  active(id: string, t: number) {
    const step = this.get(id);
    return t >= step.start && t < step.end;
  }

  /** 0..1 through a step, eased. Instant steps jump from 0 to 1. */
  progress(id: string, t: number, ease: Ease = linear) {
    const step = this.get(id);
    if (step.end <= step.start) return t >= step.start ? 1 : 0;
    return ease(clamp01((t - step.start) / (step.end - step.start)));
  }

  /** Characters of a type() step visible at t. */
  text(id: string, t: number) {
    const step = this.get(id);
    if (step.kind !== 'type') throw new Error(`"${id}" is not a type step`);
    const count = step.keys.filter(k => t >= k).length;
    return [...step.text].slice(0, count).join('');
  }

  /** Time of the most recent keystroke at or before t, for caret blinking. */
  lastKey(id: string, t: number) {
    const step = this.get(id);
    if (step.kind !== 'type') return step.start;
    return step.keys.filter(k => k <= t).at(-1) ?? step.start;
  }

  /** True while the mouse button is held on a target. */
  pressed(target: string, t: number) {
    return this.steps.some(s => s.kind === 'click' && s.target === target && t >= s.start && t < s.end);
  }

  ofKind<K extends StepKind>(kind: K) {
    return this.steps.filter((s): s is Extract<Step, { kind: K }> => s.kind === kind);
  }
}

/** Text carets blink after typing stops. Solid while typing, 530ms on/off after. */
export function caretVisible(t: number, since: number) {
  const idle = t - since;
  if (idle < 0.5) return true;
  return Math.floor((idle - 0.5) / 0.53) % 2 === 1;
}

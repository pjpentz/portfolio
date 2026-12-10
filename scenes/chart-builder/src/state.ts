import { caretVisible, clamp01, contains, cubicBezier, cursorShown, smooth, type Point } from '@portfolio/demo-engine';
import type { ChartKind, ChartType, WizardStep } from '@portfolio/ui-chart-builder';
import { csvText } from '@portfolio/ui-chart-builder';
import { CARD, CURSOR_WINDOWS, script } from './script.ts';

export const cursorOpacity = (t: number) => cursorShown(CURSOR_WINDOWS, t, 0.15, 0.3);

/** Tailwind's transition-opacity on the card's edit buttons. */
const TOOLBAR_FADE = 0.15;
/** The tool's shadcn dialog: fades and zooms from 95% over 200 ms, CSS ease, both ways. */
const DIALOG_FADE = 0.2;
const ease = cubicBezier(0.25, 0.1, 0.25, 1);

export type BuilderState = {
  /** 0..1: the Configure data wizard and its overlay. */
  wizard: number;
  step: WizardStep;
  csv: string;
  focused: boolean;
  caret: boolean;
  /** Whether the page has data: not before the views are generated, nor after Cancel. */
  data: boolean;
  kind: ChartKind;
  /** Seconds since the chart was drawn, for its appear animation. */
  age: number;
  /** 0..1: the card's edit buttons, shown while the pointer is over the card; undefined when they're not drawn. */
  toolbar?: number;
  /** Configure Chart; `open` runs 0..1 as it fades in and back as it fades out. */
  dialog?: { selected: ChartType; open: number };
};

const inside = (p: Point | null) => p !== null && contains(CARD, p);

/** When the pointer first crosses into the chart card on its way to Configure Chart. */
function entersCard(cursorAt: (t: number) => Point | null): number | null {
  const move = script.get('toConfigure');
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = move.start + ((move.end - move.start) * i) / steps;
    if (inside(cursorAt(t))) return t;
  }
  return null;
}

export function builderAt(t: number, cursorAt: (t: number) => Point | null): BuilderState {
  const generated = script.done('generate', t);
  // Cancel discards the unsaved view in one frame, as the tool does; then the wizard opens again.
  const cancelled = script.done('cancel', t);
  const wizard = !generated ? 1 : cancelled ? smooth(script.progress('reopen', t)) : 0;
  const step: WizardStep = script.done('next', t) && !generated ? 'review' : 'entry';

  // The CSV box: empty with its placeholder, filled by the paste. Focus follows mouse down:
  // it comes in as the click on the box presses and goes as the press on Continue does.
  const pasted = script.done('paste', t) && !generated;
  const focused = script.started('focus', t) && !script.started('next', t);
  const since = pasted ? script.time('paste') : script.time('focus');
  const caret = focused && caretVisible(t, since);

  // The page: empty until the views are generated, and empty again after Cancel.
  const data = generated && !cancelled;
  const line = script.done('apply', t) && !cancelled;
  const kind: ChartKind = line ? 'line' : 'bar';
  const age = line ? t - script.time('apply.end') : t - script.time('generate.end');

  // The card's edit buttons fade in as the pointer crosses into it, and go when the dialog covers it.
  // They're laid out from the move on, so Configure Chart can be measured before it shows.
  let toolbar: number | undefined;
  if (script.started('toConfigure', t) && !script.done('configure', t)) {
    const entered = entersCard(cursorAt);
    toolbar = entered === null ? 0 : clamp01((t - entered) / TOOLBAR_FADE);
  }

  // The wizard is a plain div in the tool: it goes in one frame. Configure Chart is a dialog that fades.
  const opened = script.time('configure.end');
  const closed = script.time('apply.end');
  const open = t < opened ? 0 : t < closed ? ease((t - opened) / DIALOG_FADE) : 1 - ease((t - closed) / DIALOG_FADE);
  return {
    wizard,
    step,
    csv: pasted ? csvText : '',
    focused: focused && !generated,
    caret,
    data,
    kind,
    age,
    toolbar,
    dialog: open > 0 ? { selected: script.done('pickLine', t) ? 'line' : 'bar', open } : undefined,
  };
}

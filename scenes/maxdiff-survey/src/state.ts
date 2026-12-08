import { clamp01, cubicBezier, mix } from '@portfolio/demo-engine';
import { answers, shown, type QuestionScreenProps } from '@portfolio/ui-maxdiff';
import { PAGE, SHORT, script } from './script.ts';

/** Tailwind's default transition curve, which the tool's progress bar eases on. */
const tailwind = cubicBezier(0.4, 0, 0.2, 1);
/** The window's resize: it settles into place growing, and eases both ways shrinking back. */
const settle = cubicBezier(0, 0, 0.2, 1);
const TOTAL = 12;
const [first, second] = answers;

/** The respondent's first question, picked as they picked it. */
const MOST = first!.items.indexOf(first!.most);
const LEAST = first!.items.indexOf(first!.least);

export type SurveyState = {
  /** The window's height: short around the welcome card, tall around a question. */
  height: number;
  /** 0..1: the welcome card over the question, for the loop's return. */
  welcome: number;
  question?: Omit<QuestionScreenProps, 'hovered' | 'style'>;
};

export function surveyAt(t: number): SurveyState {
  const started = script.done('begin', t);
  // Editorial: the window resizes to fit each screen, which a browser window
  // wouldn't, and the welcome card comes back as a new visit would open it.
  const back = script.progress('reset', t);
  const tall = settle(script.progress('grow', t)) * (1 - tailwind(back));
  const height = mix(SHORT, PAGE.height, tall);
  if (!started) return { height, welcome: 1 };
  const welcome = back;
  if (!script.done('advance', t)) {
    return {
      height,
      welcome,
      question: {
        number: 1,
        total: TOTAL,
        items: shown(first!),
        most: script.done('pickMost', t) ? MOST : undefined,
        least: script.done('pickLeast', t) ? LEAST : undefined,
      },
    };
  }
  // The tool redraws the next question at once and eases the bar over 0.3 s.
  const bar = tailwind(clamp01((t - script.time('advance.end')) / 0.3));
  return {
    height,
    welcome,
    question: { number: 2, total: TOTAL, items: shown(second!), progress: mix(1, 2, bar) / TOTAL },
  };
}

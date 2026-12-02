import type { CSSProperties } from 'react';
import { Check } from '../lucide.tsx';
import { mix } from '../motion.ts';
import { cssEase, type OnboardingTryPhase } from './wizard.ts';
import { OnboardingFooter, OnboardingHeader, type PrimaryButtonState } from './OnboardingFrame.tsx';

export type TryScreenProps = {
  phase: OnboardingTryPhase;
  /** The phase before this one, and the seconds since the phase changed: the target's edge color follows in 150 ms. */
  previousPhase: OnboardingTryPhase;
  phaseSince: number;
  /** What has been typed into the practice field so far. */
  typedText: string;
  /** Seconds since the caret element mounted, for its blink. */
  caretAge: number;
  /** The start and stop shortcuts as the app labels them. */
  startLabel: string;
  stopLabel: string;
  primary: PrimaryButtonState;
  /** The screen's 150 ms entrance, from the page. */
  style?: CSSProperties;
};

const LIVE_PHASES: readonly OnboardingTryPhase[] = ['starting', 'listening', 'transcribing', 'finalizing', 'typing'];

/** The practice field's edge color: `.onboarding-target` at rest, `-live` while a dictation runs, `-transcribing` while it transcribes. */
const borderOf = (phase: OnboardingTryPhase) => (phase === 'transcribing' ? '--color-border-5' : LIVE_PHASES.includes(phase) ? '--color-border-4' : '--color-border-3');

/**
 * OnboardingTryScreen, insert mode. Cursor target: `onboarding.primary`, the
 * Done button. The app's Review mode, Copy button, hotkey conflict card and
 * errors aren't drawn.
 */
export function OnboardingTryScreen({ phase, previousPhase, phaseSince, typedText, caretAge, startLabel, stopLabel, primary, style }: TryScreenProps) {
  const instruction = (() => {
    if (phase === 'arming' || phase === 'starting') return '';
    if (phase === 'listening') return `Listening — press ${stopLabel} to finish`;
    if (phase === 'transcribing') return 'Transcribing…';
    if (phase === 'finalizing') return 'Inserting…';
    if (phase === 'typing') return 'Inserting…';
    if (phase === 'success') return 'success';
    return 'ready';
  })();
  // The app's 150 ms transition on the field's color and glow, from the phase change.
  const p = cssEase(Math.min(1, phaseSince / 0.15));
  const glow = mix(previousPhase === 'transcribing' ? 1 : 0, phase === 'transcribing' ? 1 : 0, p);
  const targetStyle: CSSProperties = {
    borderColor: p >= 1 ? `rgb(var(${borderOf(phase)}))` : `color-mix(in srgb, rgb(var(${borderOf(phase)})) ${p * 100}%, rgb(var(${borderOf(previousPhase)})))`,
    boxShadow: glow > 0 ? `0 0 0 ${mix(0, 1, glow)}px rgb(var(--color-border-5) / ${0.14 * glow})` : undefined,
  };
  // The caret restarts its one-second blink when it mounts: on for the first 49%.
  const caretOn = caretAge % 1 < 0.49;
  const caret = <span className="onboarding-caret" aria-hidden="true" style={{ opacity: caretOn ? 1 : 0 }} />;

  return (
    <section className="onboarding-screen" style={style}>
      <div className="onboarding-content onboarding-try-content">
        <OnboardingHeader title="Try it" />
        <div className={`onboarding-instruction ${phase === 'success' ? 'onboarding-instruction-success' : ''}`} aria-live="polite">
          {instruction === 'ready' ? (
            <>
              <span>Press</span>
              <span className="onboarding-keycap">{startLabel}</span>
              <span>and say something</span>
            </>
          ) : null}
          {instruction === 'success' ? (
            <>
              <span className="onboarding-success-mark">
                <Check size={12} strokeWidth={1.5} absoluteStrokeWidth />
              </span>
              <span className="onboarding-success-copy">
                <span className="onboarding-success-label">That’s it</span>
              </span>
            </>
          ) : null}
          {instruction && !['ready', 'success'].includes(instruction) ? <span>{instruction}</span> : null}
        </div>
        <div className="onboarding-target" style={targetStyle}>
          <div className="onboarding-target-header" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="onboarding-target-body" role="textbox" aria-label="Practice text target" aria-readonly={true}>
            {!typedText ? caret : null}
            {!typedText ? <span className="onboarding-target-placeholder">Your words land here</span> : <span>{typedText}</span>}
            {typedText ? caret : null}
          </div>
        </div>
      </div>
      <OnboardingFooter back primaryLabel="Done" primary={primary} />
    </section>
  );
}

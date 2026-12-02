import { target } from '@portfolio/demo-engine/react';
import type { ReactNode } from 'react';
import { mix, tween, type Tween } from '../motion.ts';
import { cssEase } from './wizard.ts';

export function OnboardingHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="onboarding-header">
      <h1 className="onboarding-title">{title}</h1>
      {subtitle ? <p className="onboarding-subtitle">{subtitle}</p> : null}
    </header>
  );
}

/** What the primary button's two transitions (opacity and hover color, 150 ms each) need. */
export type PrimaryButtonState = {
  /** Off while the screen's gate is closed: the button sits at 35%. */
  enabled: Tween;
  hover: Tween;
};

/** A color that CSS would cross-fade from one variable to another. */
const fadeBetween = (from: string, to: string, p: number) => (p <= 0 ? undefined : `color-mix(in srgb, rgb(var(${to})) ${p * 100}%, rgb(var(${from})))`);

/**
 * OnboardingFooter. Cursor targets: `onboarding.back`, and `onboarding.primary`
 * for the Set up, Continue and Done button, which shows the arrow while disabled.
 */
export function OnboardingFooter({ back = false, primaryLabel, primary }: { back?: boolean; primaryLabel: string; primary: PrimaryButtonState }) {
  const enabled = tween(primary.enabled, 150, cssEase);
  // :hover:not(:disabled) starts matching once the button is both hovered and enabled.
  const hoverSince = primary.hover.on ? Math.min(primary.hover.since, primary.enabled.since) : primary.hover.since;
  const hover = primary.enabled.on ? tween({ on: primary.hover.on, since: hoverSince }, 150, cssEase) : 0;
  return (
    <footer className="onboarding-footer">
      {back ? (
        // Back uses the ghost treatment: plain text one shade lighter than
        // the default, with no decoration or accent.
        <span className="onboarding-ghost" {...target('onboarding.back', 'pointingHand')}>
          Back
        </span>
      ) : (
        <span />
      )}
      <div className="onboarding-footer-actions">
        <span
          className="onboarding-primary"
          data-disabled={primary.enabled.on ? undefined : ''}
          style={{ opacity: mix(0.35, 1, enabled), backgroundColor: fadeBetween('--color-primary-1', '--color-primary-2', hover) }}
          {...target('onboarding.primary', primary.enabled.on ? 'pointingHand' : undefined)}
        >
          {primaryLabel}
        </span>
      </div>
    </footer>
  );
}

/** OnboardingFrame: the interior screens' header, content and footer. */
export function OnboardingFrame({ title, subtitle, children, primary, style }: { title: string; subtitle?: string; children: ReactNode; primary: PrimaryButtonState; style?: React.CSSProperties }) {
  return (
    <section className="onboarding-screen" style={style}>
      <div className="onboarding-content">
        <OnboardingHeader title={title} subtitle={subtitle} />
        {children}
      </div>
      <OnboardingFooter back primaryLabel="Continue" primary={primary} />
    </section>
  );
}

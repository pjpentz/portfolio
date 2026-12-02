import { target } from '@portfolio/demo-engine/react';
import type { CSSProperties, ReactNode } from 'react';
import { Check, Mic, PersonStanding } from '../lucide.tsx';
import { mix, overlayEase } from '../motion.ts';
import { PRODUCT_NAME } from '../vendor/common/product.ts';
import type { ThemeName } from '../vendor/renderer/components/functional/visualizer/visualizerCore.ts';
import type { IntroTapeVisualizer } from '../visualizer/sources.ts';
import { IntroVisualizer } from './IntroVisualizer.tsx';
import { OnboardingFooter, OnboardingFrame, type PrimaryButtonState } from './OnboardingFrame.tsx';
import { OnboardingLevelMeter } from './OnboardingLevelMeter.tsx';
import { OnboardingModelCard } from './OnboardingModelCard.tsx';
import { OnboardingTryScreen, type TryScreenProps } from './OnboardingTryScreen.tsx';
import { cssEaseOut, MODEL_PRESENTATION, type ModelInstallJob, type OnboardingBranch, type OnboardingScreen, type OnboardingWhisperModelId } from './wizard.ts';

export type GettingStartedPageProps = {
  screen: OnboardingScreen;
  /** Seconds since the screen mounted: every screen enters over 150 ms. Infinity once settled. */
  screenAge: number;
  branch: OnboardingBranch;
  /** The Speech to text and Choose a model screens' continue button, and the footer's other buttons. */
  primary: PrimaryButtonState;
  /** Install jobs by model, for Choose a model. */
  jobs: Partial<Record<OnboardingWhisperModelId, ModelInstallJob>>;
  microphone: { live: boolean; deviceName: string; level: number };
  accessibility: 'missing' | 'ready';
  /** Seconds since the permission flash started, or null when it isn't showing. The app shows it for 650 ms. */
  flashAge: number | null;
  /** The Try screen, without what the page supplies. */
  tryScreen: Omit<TryScreenProps, 'primary' | 'style'>;
  /** The intro band's canvas source and the scene time to paint it at. */
  intro: { source: IntroTapeVisualizer | null; t: number };
  theme: ThemeName;
};

/** `animation: onboarding-screen-in 150ms cubic-bezier(0.2, 0, 0, 1)`: fade in while rising 3 px. */
function screenEntrance(age: number): CSSProperties | undefined {
  if (age >= 0.15) return undefined;
  const p = overlayEase(Math.max(0, age) / 0.15);
  return { opacity: p, transform: `translateY(${mix(3, 0, p)}px)` };
}

/** `animation: onboarding-card-flash 600ms ease-out`: a 2 px ring that fades out. */
function flashStyle(age: number | null): CSSProperties | undefined {
  if (age === null || age >= 0.6) return undefined;
  const p = cssEaseOut(Math.max(0, age) / 0.6);
  return { boxShadow: `0 0 0 ${mix(2, 0, p)}px rgb(var(--color-border-5) / ${mix(0.35, 0, p)})` };
}

function ProviderOption({ selected, title, detail, name }: { selected: boolean; title: string; detail: string; name: string }) {
  return (
    <span className={`onboarding-option ${selected ? 'onboarding-option-selected' : ''}`} role="radio" aria-checked={selected} {...target(name, 'pointingHand')}>
      <span className="onboarding-option-label">
        <span className="onboarding-option-title">{title}</span>
        <span className="onboarding-option-detail">{detail}</span>
      </span>
      <span className="onboarding-radio" aria-hidden="true" />
    </span>
  );
}

/**
 * Saywave's GettingStartedPage (views/GettingStarted), props-only: the screen,
 * the model jobs, the microphone, the permission and the Try phase come in as
 * values, and the window's IPC, snapshot polling, timers and CSS animations
 * are gone. Same markup, classes and copy as the app, with spans where the app
 * has buttons.
 *
 * Cursor targets. Scripts aim at these names; keep them stable.
 *  - onboarding.primary: Set up, Continue, Done
 *  - onboarding.back
 *  - onboarding.option.openai, onboarding.option.local
 *  - onboarding.install.base, .small, .medium
 *  - onboarding.enableMic, onboarding.openAccessibility
 *
 * Screens drawn: Intro, Speech to text, Choose a model, Microphone, Text
 * insertion and Try it in insert mode. Connect OpenAI, errors and Review mode
 * are not.
 */
export function GettingStartedPage({ screen, screenAge, branch, primary, jobs, microphone, accessibility, flashAge, tryScreen, intro, theme }: GettingStartedPageProps) {
  const entrance = screenEntrance(screenAge);
  const flash = flashStyle(flashAge);

  const renderScreen = (): ReactNode => {
    if (screen === 'intro') {
      return (
        <div className="onboarding-screen" style={entrance}>
          <IntroVisualizer source={intro.source} t={intro.t} theme={theme} />
          <div className="onboarding-content onboarding-intro-content">
            <p className="onboarding-wordmark">{PRODUCT_NAME.toLowerCase()}</p>
            <p className="onboarding-tagline">Dictation for your Mac</p>
          </div>
          <OnboardingFooter primaryLabel="Set up" primary={primary} />
        </div>
      );
    }

    if (screen === 'speech-to-text') {
      return (
        <OnboardingFrame title="Speech to text" subtitle="Choose where transcription runs" primary={primary} style={entrance}>
          <div className="onboarding-rows" role="radiogroup" aria-label="Transcription provider">
            <ProviderOption selected={branch === 'openai'} title="OpenAI cloud" detail="Best accuracy, needs an OpenAI key" name="onboarding.option.openai" />
            <ProviderOption selected={branch === 'local'} title="On this mac" detail="Private and offline, downloads a model" name="onboarding.option.local" />
          </div>
        </OnboardingFrame>
      );
    }

    if (screen === 'choose-model') {
      return (
        <OnboardingFrame title="Choose a model" subtitle="OpenAI's Whisper model, runs locally" primary={primary} style={entrance}>
          <div className="onboarding-rows">
            {MODEL_PRESENTATION.map(model => (
              <OnboardingModelCard key={model.id} model={model} job={jobs[model.id]} />
            ))}
          </div>
        </OnboardingFrame>
      );
    }

    if (screen === 'microphone') {
      return (
        <OnboardingFrame title="Microphone" subtitle="macOS permission" primary={primary} style={entrance}>
          <div className="onboarding-action-card" style={flash}>
            {microphone.live ? (
              <>
                <div className="onboarding-status-line w-full min-w-0">
                  <Check className="shrink-0" size={14} />
                  <span className="min-w-0 flex-1 truncate" title={microphone.deviceName}>
                    {microphone.deviceName}
                  </span>
                </div>
                <OnboardingLevelMeter level={microphone.level} />
              </>
            ) : (
              <>
                <span className="onboarding-inline-action" {...target('onboarding.enableMic', 'pointingHand')}>
                  <Mic size={16} /> Enable microphone
                </span>
                <p className="onboarding-card-copy">{PRODUCT_NAME} records only while a dictation is running</p>
              </>
            )}
          </div>
        </OnboardingFrame>
      );
    }

    if (screen === 'text-insertion') {
      return (
        <OnboardingFrame title="Text insertion" subtitle="macOS permission" primary={primary} style={entrance}>
          <div className="onboarding-action-card" style={flash}>
            {accessibility === 'ready' ? (
              <>
                <div className="onboarding-status-line">
                  <Check size={14} /> Insert on
                </div>
                <p className="onboarding-status-detail">Picked up at once — nothing else to switch</p>
              </>
            ) : (
              <>
                <span className="onboarding-inline-action" {...target('onboarding.openAccessibility', 'pointingHand')}>
                  <PersonStanding size={16} /> Open Accessibility settings
                </span>
                <p className="onboarding-card-copy">{PRODUCT_NAME} types finished text wherever your cursor is</p>
              </>
            )}
          </div>
        </OnboardingFrame>
      );
    }

    return <OnboardingTryScreen {...tryScreen} primary={primary} style={entrance} />;
  };

  return (
    <main className={`onboarding-root ${screen === 'intro' ? 'onboarding-intro' : ''}`}>
      <div className="onboarding-window">
        <div className="onboarding-drag-region" aria-hidden="true" />
        {renderScreen()}
      </div>
    </main>
  );
}

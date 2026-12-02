import { cubicBezier } from '@portfolio/demo-engine';

/**
 * WindowManager.ONBOARDING_WINDOW (main/services/WindowManager.ts): the window is
 * 400 wide, 274 tall on the intro and 424 tall on every other screen. The renderer
 * can only ask for one of the two; on macOS `setBounds` animates the change.
 */
export const ONBOARDING_WINDOW = { width: 400, introHeight: 274, interiorHeight: 424 } as const;

/** How long macOS takes to animate the window between its two heights. */
export const WINDOW_RESIZE_SECONDS = 0.25;

/** The screens the demo shows (OnboardingScreen in common/types/onboarding.ts, minus Connect OpenAI). */
export type OnboardingScreen = 'intro' | 'speech-to-text' | 'choose-model' | 'microphone' | 'text-insertion' | 'try';

export type OnboardingBranch = 'openai' | 'local';

export type OnboardingWhisperModelId = 'base.en' | 'small.en' | 'medium.en';

/** MODEL_PRESENTATION (views/GettingStarted/onboardingWizard.ts), as the app has it. */
export const MODEL_PRESENTATION: ReadonlyArray<{
  id: OnboardingWhisperModelId;
  name: string;
  size: string;
  speed: 1 | 2 | 3;
  accuracy: 1 | 2 | 3;
}> = [
  { id: 'base.en', name: 'Base', size: '150 MB', speed: 3, accuracy: 1 },
  { id: 'small.en', name: 'Small', size: '500 MB', speed: 2, accuracy: 2 },
  { id: 'medium.en', name: 'Medium', size: '1.5 GB', speed: 1, accuracy: 3 },
];

/** The part of ModelInstallJobSnapshot the card reads. */
export type ModelInstallJob = {
  phase: 'queued' | 'downloading' | 'verifying' | 'installing' | 'installed';
  percentage: number;
};

export const formatModelProgress = (job: ModelInstallJob): string => {
  if (job.phase === 'installed') return 'Installed';
  if (job.phase === 'verifying') return 'Verifying…';
  if (job.phase === 'installing') return 'Installing…';
  if (job.phase === 'queued') return 'Queued…';
  return `${Math.max(0, Math.min(100, Math.round(job.percentage)))}%`;
};

/** The Try screen's phases (OnboardingTryUiPhase and the pipeline's), as far as the demo reaches them. */
export type OnboardingTryPhase = 'arming' | 'armed' | 'starting' | 'listening' | 'transcribing' | 'finalizing' | 'typing' | 'success';

/**
 * typeTryResult (GettingStartedPage.tsx): the result types in ticks 22 ms apart,
 * each adding `ceil(length / 32)` characters, so a sentence takes about half a second.
 */
export const TYPING_TICK_SECONDS = 0.022;
export const typedCharacters = (length: number, since: number): number => {
  if (since < 0) return 0;
  const perTick = Math.max(1, Math.ceil(length / 32));
  // The first tick runs at once; each later one waits 22 ms.
  return Math.min(length, perTick * (Math.floor(since / TYPING_TICK_SECONDS + 1e-9) + 1));
};

/** The height the window has `since` seconds after it was asked to change. */
export function windowHeightAt(from: number, to: number, since: number): number {
  const p = Math.min(1, Math.max(0, since / WINDOW_RESIZE_SECONDS));
  return from + (to - from) * windowEase(p);
}

/** NSWindow's animated setFrame eases in and out. */
const windowEase = cubicBezier(0.42, 0, 0.58, 1);

/** CSS's default `ease`, for the app's `transition: opacity 150ms` rules that name no timing function. */
export const cssEase = cubicBezier(0.25, 0.1, 0.25, 1);
/** CSS `ease-out`, for the permission flash. */
export const cssEaseOut = cubicBezier(0, 0, 0.58, 1);

/** Seconds after the result arrives until the last tick, when the phase becomes `success`. */
export const typingSeconds = (length: number): number => (Math.ceil(length / Math.max(1, Math.ceil(length / 32))) - 1) * TYPING_TICK_SECONDS;

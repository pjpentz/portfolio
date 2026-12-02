import { clamp01, cursorShown, HOVER_LEAD, smooth, toggleAt, type HoverWindow, type Script } from '@portfolio/demo-engine';
import {
  at,
  frameOf,
  INTRO_BAND,
  INTRO_TAPE_SPEED,
  IntroTapeVisualizer,
  LiveVisualizer,
  LoaderVisualizer,
  MODEL_PRESENTATION,
  ONBOARDING_WINDOW,
  onboardingVideo as sample,
  scriptedVoice,
  SHORTCUTS,
  typedCharacters,
  windowHeightAt,
  type GettingStartedPageProps,
  type ModelInstallJob,
  type OnboardingScreen,
  type OnboardingTryPhase,
  type PillPhase,
  type PrimaryButtonState,
  type RecordingPillProps,
  type Tween,
} from '@portfolio/ui-saywave';
import { AX_DELAY, DICTATION_SEED, INSTALL_SECONDS, MIC_CHECK, MIC_DELAY, script } from './script.ts';

const time = (ref: string) => script.time(ref);

/** The product's device name for a MacBook's built-in input (what getUserMedia reports as the track's label). */
export const DEVICE_NAME = 'MacBook Pro Microphone';

// Moments the product state changes, read once from the timeline.
const SET_UP = time('setUp.end');
const PICK_LOCAL = time('pickLocal.end');
const INSTALL = time('install.end');
const TRY = time('continue4.end');
const START = time('start');
const SPEAK = time('speak');
const STOP = time('stop');
const PILL_IN = time('pillIn');
const PILL_OUT = time('pillOut');
const GONE = time('pillOut.end');
const TYPE = time('typing');
const SUCCESS = time('typing.end');
const LOOP = time('loop');
const END = script.duration;

/** The screens, each from the click that opens it. The loop returns to the intro. The first one has always been there, so the loop opens on it settled. */
const SCREENS: readonly (readonly [number, OnboardingScreen])[] = [
  [-Infinity, 'intro'],
  [SET_UP, 'speech-to-text'],
  [time('continue1.end'), 'choose-model'],
  [time('continue2.end'), 'microphone'],
  [time('continue3.end'), 'text-insertion'],
  [TRY, 'try'],
  [LOOP, 'intro'],
];

/** The install: Small, sped up to 1.6 s. Editorial; the app downloads at the network's pace. */
const INSTALL_PHASES = { download: INSTALL_SECONDS - 0.34, verify: 0.14, install: 0.2 } as const;
const INSTALLED = time('installed');
const MIC_LIVE = time('micLive');
const AX_READY = time('axReady');
/** The permission flash starts as the permission lands and shows for 650 ms. */
const FLASH_SECONDS = 0.65;

function installJob(t: number): ModelInstallJob | undefined {
  if (t < INSTALL || t >= LOOP) return undefined;
  const since = t - INSTALL;
  if (since < INSTALL_PHASES.download) return { phase: 'downloading', percentage: (since / INSTALL_PHASES.download) * 100 };
  if (since < INSTALL_PHASES.download + INSTALL_PHASES.verify) return { phase: 'verifying', percentage: 100 };
  if (t < INSTALLED) return { phase: 'installing', percentage: 100 };
  return { phase: 'installed', percentage: 100 };
}

/**
 * Hover follows intent, like the engine's own: the primary button lights up as
 * the cursor settles on it and lets go at the click, before the next screen's
 * button appears under the resting cursor.
 */
const PRIMARY_HOVER: HoverWindow[] = [
  ['toSetUp', 'setUp'],
  ['toContinue1', 'continue1'],
  ['toContinue2', 'continue2'],
  ['toContinue3', 'continue3'],
  ['toContinue4', 'continue4'],
].map(([move, click]) => [time(`${move}.end`) - HOVER_LEAD, time(`${click}.end`)] as const);

/** The footer button's gate on each screen: open on arrival, or opening as the screen's task finishes. */
function primaryEnabled(screen: OnboardingScreen, t: number): Tween {
  const gate = screen === 'choose-model' ? INSTALLED : screen === 'microphone' ? MIC_LIVE : screen === 'text-insertion' ? AX_READY : -Infinity;
  return t >= gate ? { on: true, since: gate === -Infinity ? Infinity : t - gate } : { on: false, since: Infinity };
}

// The takes. One scripted voice per speaker moment, read by the meter and the pill.
const dictation = scriptedVoice([{ start: SPEAK, text: sample.tryText }], { seed: DICTATION_SEED });
const micVoice = scriptedVoice([{ start: MIC_LIVE + 0.2, text: MIC_CHECK }], { seed: 'v04-mic' });

const live = new LiveVisualizer({ styleId: sample.setup.styleId, start: PILL_IN, voice: dictation, presentation: () => 'tape', seed: 'v04-pill' });
const loader = new LoaderVisualizer({ styleId: sample.setup.styleId, start: STOP, from: live, presentation: 'tape' });

// The intro's band runs from each time the intro mounts. The loop's end must match its
// start, so the opening tape has already run as long as the closing one will have.
const introBand = (mount: number) => new IntroTapeVisualizer({ styleId: 'classicTape', width: INTRO_BAND.width, height: INTRO_BAND.height, mount, speed: INTRO_TAPE_SPEED });
const openingTape = introBand(-(END - LOOP));
const closingTape = introBand(LOOP);

const TRY_PHASES: readonly (readonly [number, OnboardingTryPhase])[] = [
  [0, 'arming'],
  [TRY + 0.08, 'armed'],
  [START, 'starting'],
  [START + 0.12, 'listening'],
  [STOP, 'transcribing'],
  [PILL_OUT, 'finalizing'],
  [TYPE, 'typing'],
  [SUCCESS, 'success'],
  [LOOP, 'arming'],
];

/**
 * Scene state at time t, derived only from the timeline. The page's props are the
 * product's own: the screen, the install job, the microphone, the permission and
 * the Try phase. Everything the product animates arrives as an age in seconds.
 */
export function sceneState(_s: Script, t: number) {
  let screenIndex = 0;
  SCREENS.forEach(([from], i) => {
    if (t >= from) screenIndex = i;
  });
  const [screenFrom, screen] = SCREENS[screenIndex] ?? SCREENS[0]!;

  // The window resizes when the screen changes between the intro and the rest.
  const height =
    t < SET_UP
      ? ONBOARDING_WINDOW.introHeight
      : t < LOOP
        ? windowHeightAt(ONBOARDING_WINDOW.introHeight, ONBOARDING_WINDOW.interiorHeight, t - SET_UP)
        : windowHeightAt(ONBOARDING_WINDOW.interiorHeight, ONBOARDING_WINDOW.introHeight, t - LOOP);

  const primary: PrimaryButtonState = { enabled: primaryEnabled(screen, t), hover: toggleAt(PRIMARY_HOVER, t) };

  const micAge = t - MIC_LIVE;
  const flashStart = screen === 'microphone' ? MIC_LIVE : screen === 'text-insertion' ? AX_READY : Infinity;
  const flashAge = t >= flashStart && t < flashStart + FLASH_SECONDS ? t - flashStart : null;

  // Try phase, with the previous one for the field's 150 ms edge transition.
  let phaseIndex = 0;
  TRY_PHASES.forEach(([from], i) => {
    if (t >= from) phaseIndex = i;
  });
  const [phaseFrom, phase] = TRY_PHASES[phaseIndex] ?? TRY_PHASES[0]!;
  const previousPhase = TRY_PHASES[Math.max(0, phaseIndex - 1)]?.[1] ?? 'arming';
  const typing = t >= TYPE && t < LOOP;
  const typedText = typing ? sample.tryText.slice(0, typedCharacters(sample.tryText.length, t - TYPE)) : '';
  // The caret mounts with the Try screen, and again when the first character moves it behind the text.
  const caretFrom = typing ? TYPE : TRY;

  const pillPhase: PillPhase = t < STOP ? 'recording' : t < PILL_OUT ? 'processing' : 'exiting';
  const pill: Omit<RecordingPillProps, 'visualizer'> & { visible: boolean } = {
    visible: t >= PILL_IN && t < GONE,
    phase: pillPhase,
    layout: 'expanded',
    layoutSince: Infinity,
    presence: t < PILL_OUT ? { on: true, since: t - PILL_IN } : { on: false, since: t - PILL_OUT },
    hover: at(false),
    stopped: { on: t >= STOP, since: t >= STOP ? t - STOP : Infinity },
    seconds: Math.max(0, Math.floor(Math.min(t, STOP) - PILL_IN)),
    refinementLabel: 'No transform',
    modelLabel: null,
    transformsAvailable: true,
    targets: false,
  };

  const page: Omit<GettingStartedPageProps, 'intro' | 'theme'> = {
    screen,
    screenAge: t - screenFrom,
    branch: t >= PICK_LOCAL && t < LOOP ? 'local' : 'openai',
    primary,
    jobs: { [MODEL_PRESENTATION[1]!.id]: installJob(t) },
    microphone: { live: screen === 'microphone' && t >= MIC_LIVE, deviceName: DEVICE_NAME, level: Math.min(1, micVoice.at(frameOf(t)).level) },
    accessibility: t >= AX_READY && t < LOOP ? 'ready' : 'missing',
    flashAge,
    tryScreen: {
      phase,
      previousPhase,
      phaseSince: t - phaseFrom,
      typedText,
      caretAge: t - caretFrom,
      startLabel: SHORTCUTS.start,
      stopLabel: SHORTCUTS.stopInsert,
    },
  };

  return {
    height,
    page,
    intro: { source: t < LOOP ? openingTape : closingTape, t },
    pill,
    visualizer: { live, loader, paletteId: sample.setup.paletteId },
  };
}

export type SceneState = ReturnType<typeof sceneState>;

/**
 * The cursor shows only while the hand is on the mouse: in as it sets out for
 * Set up, out once it has reached the desktop and the hand goes to ⌥ Space.
 */
export const cursorOpacity = (t: number) => cursorShown([[script.get('toSetUp').start, script.get('toDesk').end]], t);

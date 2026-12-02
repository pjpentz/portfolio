import { timeline, type Point, type Shots } from '@portfolio/demo-engine';
import { getDefaultPillCenter, MOTION, ONBOARDING_WINDOW, onboardingVideo, scriptedVoice, typingSeconds } from '@portfolio/ui-saywave';

// World units are real UI pixels. The world is the "screen": a plain desktop,
// which is the card itself, at the 896 × 672 design size.
export const WORLD = { width: 896, height: 672 };

/** Where Saywave places the pill: bottom center, 40 px above the screen's bottom edge. */
export const HOME: Point = getDefaultPillCenter({ x: 0, y: 0, ...WORLD });

/**
 * The onboarding window's top left. It sits centered over the pill's home, with 32 px of
 * desktop between its full height and the pill, and grows and shrinks downward from here
 * (WindowManager keeps x and y when it resizes).
 */
export const WINDOW: Point = { x: (WORLD.width - ONBOARDING_WINDOW.width) / 2, y: 128 };

/** A patch of empty desktop where the cursor rests when it isn't working the window. */
export const DESK = { x: 664, y: 272, size: 24 };

/** What Patrick says to the Try screen. The scene's `sample.tryText` is what lands. */
export const DICTATION_SEED = 'v04-dictation';
export const DICTATION_SECONDS = scriptedVoice([{ start: 0, text: onboardingVideo.tryText }], { seed: DICTATION_SEED }).end;
/** What the Microphone card hears, said as the card goes live. */
export const MIC_CHECK = 'Testing, one, two, three.';

const exit = MOTION.exit / 1000;
/** The model install, sped up from the network's pace to this long (editorial). */
export const INSTALL_SECONDS = 1.6;
/** Seconds between the Microphone click and the card going live: the macOS prompt, skipped. */
export const MIC_DELAY = 0.15;
/** Seconds between the Accessibility click and "Insert on": System Settings, skipped. */
export const AX_DELAY = 0.4;

/**
 * Directed from the product's source (no recording). Pace follows the approved
 * GummyGrab numbers: short dwells before clicks, 0.2 s after one, no hesitation
 * over choices. Durations are relative, so lengthening a pause moves everything after it.
 */
export const script = timeline()
  // The intro holds with the tape drifting, the cursor resting on the desk.
  .wait(0.4)
  .move('onboarding.primary', { id: 'toSetUp', duration: 0.7, arc: 0.05, anchor: { x: 0.45, y: 0.55 } })
  .wait(0.16)
  .click('onboarding.primary', { id: 'setUp' })
  // Speech to text: the window grows to 424 as the screen changes.
  .wait(0.15)
  .move('onboarding.option.local', { id: 'toLocal', duration: 0.55, arc: -0.04, anchor: { x: 0.72, y: 0.35 } })
  .wait(0.16)
  .click('onboarding.option.local', { id: 'pickLocal' })
  .wait(0.2)
  .move('onboarding.primary', { id: 'toContinue1', duration: 0.55, arc: 0.04, anchor: { x: 0.45, y: 0.55 } })
  .wait(0.16)
  .click('onboarding.primary', { id: 'continue1' })
  // Choose a model: Small, 500 MB. The install is sped up to 1.6 s (editorial).
  .wait(0.15)
  .move('onboarding.install.small', { id: 'toInstall', duration: 0.6, arc: -0.04, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.16)
  .click('onboarding.install.small', { id: 'install' })
  // The cursor heads for Continue while the model installs, and waits there for it to light up.
  .span('installed', 0, { at: `install.end+${INSTALL_SECONDS}` })
  .wait(0.45)
  .move('onboarding.primary', { id: 'toContinue2', duration: 0.55, arc: 0.04, anchor: { x: 0.45, y: 0.55 } })
  .wait(INSTALL_SECONDS + 0.3 - 0.45 - 0.55)
  .click('onboarding.primary', { id: 'continue2' })
  // Microphone: Enable, then the card flips to the device and its level meter.
  .wait(0.15)
  .move('onboarding.enableMic', { id: 'toMic', duration: 0.65, arc: -0.04, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.16)
  .click('onboarding.enableMic', { id: 'enableMic' })
  .span('micLive', 0, { at: `enableMic.end+${MIC_DELAY}` })
  .wait(0.5)
  .move('onboarding.primary', { id: 'toContinue3', duration: 0.65, arc: 0.04, anchor: { x: 0.45, y: 0.55 } })
  .wait(0.16)
  .click('onboarding.primary', { id: 'continue3' })
  // Text insertion: Open Accessibility settings, then "Insert on" with the card's flash.
  .wait(0.15)
  .move('onboarding.openAccessibility', { id: 'toAx', duration: 0.65, arc: -0.04, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.16)
  .click('onboarding.openAccessibility', { id: 'openAx' })
  .span('axReady', 0, { at: `openAx.end+${AX_DELAY}` })
  .wait(AX_DELAY + 0.45)
  .move('onboarding.primary', { id: 'toContinue4', duration: 0.6, arc: 0.04, anchor: { x: 0.45, y: 0.55 } })
  .wait(0.16)
  .click('onboarding.primary', { id: 'continue4' })
  // Try it. The camera widens to take in the pill's home while the cursor leaves the window.
  .camera('try', { at: 'continue4.end+0.1', duration: 1.1 })
  .wait(0.06)
  .move('desk', { id: 'toDesk', duration: 0.65, arc: 0.05 })
  // ⌥ Space. The pill arrives as recording starts.
  .key('⌥Space', { id: 'start', at: 'continue4.end+1.15' })
  .span('pillIn', exit, { at: 'start+0.1' })
  .label('speak', 'start+0.4')
  .key('⌥Space', { id: 'stop', at: `speak+${(DICTATION_SECONDS + 0.25).toFixed(3)}` })
  // The tape morphs into the loader (0.7 s), which then plays; then the pill leaves.
  .span('pillOut', exit, { at: 'stop+1.2' })
  // The result types in at the app's own pace, then "That's it".
  .span('typing', typingSeconds(onboardingVideo.tryText.length), { at: 'pillOut.end+0.05' })
  // Loop: hold the result, then the window goes back to the intro as the camera returns.
  .label('loop', 'typing.end+2.5')
  .camera('window', { at: 'loop', duration: 1.6 })
  .build();

// The window shot holds the full-height window (the intro is the top of it) at up
// to 125%. The try shot adds the pill's home below it, at up to 110%. Both were
// closer (145% and 130%) until Patrick asked for a little more room on October 7,
// in step with video 01. One set of shots at every card size.
const PAD = 24;
const window = { x: WINDOW.x - PAD, y: WINDOW.y - PAD, width: ONBOARDING_WINDOW.width + PAD * 2, height: ONBOARDING_WINDOW.interiorHeight + PAD * 2 };
const pillBottom = HOME.y + 24;
const tryRect = { x: WINDOW.x - PAD, y: WINDOW.y - PAD, width: ONBOARDING_WINDOW.width + PAD * 2, height: pillBottom + PAD - (WINDOW.y - PAD) };

export const shots: Shots = {
  window: { rect: window, scale: 1.25 },
  try: { rect: tryRect, scale: 1.1 },
};

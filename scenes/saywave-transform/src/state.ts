import { clamp01, smooth, type Script } from '@portfolio/demo-engine';
import {
  at,
  LiveVisualizer,
  LoaderVisualizer,
  slackVideo as sample,
  type PillPhase,
  type RecordingPillProps,
  SHORTCUTS,
} from '@portfolio/ui-saywave';
import { script, voice } from './script.ts';

export { voice };

const time = (ref: string) => script.time(ref);

// Moments the product state changes, read once from the timeline.
const PILL_IN = time('pillIn');
/** ⌥ Space, Stop & insert: recording stops and the loader mounts. */
const STOP = time('insert');
const PILL_OUT = time('pillOut');
const GONE = time('pillOut.end');
const PASTE = time('paste');
const CLEAR = time('clear');

/** The whole video is keyboard: the hand never touches the mouse, so the cursor stays hidden. */
export const cursorOpacity = () => 0;

// Braid in Ink & Coral, the app's default palette. The tape runs from the pill's
// entrance; the loader mounts at the stop and morphs out of its last frame.
const live = new LiveVisualizer({ styleId: sample.setup.styleId, start: PILL_IN, voice, presentation: () => 'tape', seed: 'v02-braid' });
const loader = new LoaderVisualizer({ styleId: sample.setup.styleId, start: STOP, from: live, presentation: 'tape' });

/** Scene state at time t, derived only from the timeline. Nothing hovers the pill. */
export function sceneState(s: Script, t: number) {
  const phase: PillPhase = t < STOP ? 'recording' : t < PILL_OUT ? 'processing' : 'exiting';
  const seconds = Math.max(0, Math.floor(Math.min(t, STOP) - PILL_IN));

  const pill: Omit<RecordingPillProps, 'visualizer'> & { visible: boolean } = {
    visible: t >= PILL_IN && t < GONE,
    phase,
    layout: sample.setup.layout,
    layoutSince: Infinity,
    presence: t < PILL_OUT ? { on: true, since: t - PILL_IN } : { on: false, since: t - PILL_OUT },
    hover: at(false),
    stopped: { on: t >= STOP, since: t >= STOP ? t - STOP : Infinity },
    seconds,
    // The transform matched to Slack, with its model, as the app's chip prints it.
    // The chip only shows on hover, which never comes in this video.
    refinementLabel: sample.transform.name,
    modelLabel: sample.transform.model,
    transformsAvailable: true,
  };

  // The paste lands in one frame. The loop's editorial clear fades the message and
  // the caption together, so the last frame matches the first.
  const pasted = t >= PASTE && !s.done('clear', t);
  const clearing = s.started('clear', t);
  // The result fades out first and the opening placeholder fades in after it, so the two never overlap.
  const progress = s.progress('clear', t);
  const fadeOut = smooth(clamp01(progress / 0.55));
  const fadeIn = smooth(clamp01((progress - 0.55) / 0.45));
  // Once the clear is done the caret stays solid, so the last frame matches the first.
  const caretSince = s.done('clear', t) ? t : clearing ? CLEAR : pasted ? PASTE : 0;

  // The caption types each word as the voice starts it. It dims as the message
  // lands, stays beside it through the hold, and clears with it.
  const words = voice.words.map(word => t >= word.start);
  const typed = words.some(Boolean) && !s.done('clear', t);
  const dim = smooth(clamp01((t - PASTE) / 0.4));
  const captionOpacity = (1 - 0.45 * dim) * (1 - fadeOut);

  return {
    pill,
    visualizer: { live, loader },
    composer: { text: pasted ? sample.inserted : '', textOpacity: 1 - fadeOut, placeholderOpacity: pasted && !clearing ? 0 : clearing ? fadeIn : 1, clearing, caretSince },
    caption: { visible: typed, words, ended: t >= (voice.words.at(-1)?.end ?? Infinity), opacity: captionOpacity },
  };
}

export type SceneState = ReturnType<typeof sceneState>;

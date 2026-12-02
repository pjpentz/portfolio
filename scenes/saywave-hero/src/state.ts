import {
  at,
  heroVideo,
  LiveVisualizer,
  LoaderVisualizer,
  scriptedVoice,
  type PillPhase,
  type RecordingPillProps,
  type VisualizerPaletteId,
  type VisualizerStyleId,
  visualizersVideo,
} from '@portfolio/ui-saywave';
import { script, SPEECH, VOICE } from './script.ts';

const time = (ref: string) => script.time(ref);

/**
 * Each canvas's seed. The app records with Math.random; any seed is a take it
 * could produce. Pixel's is picked so one invader comes out of the write head on
 * "blue" and is still on the tape at the stop, so the loader takes it into its
 * parade. No other character shows.
 */
const SEEDS: Record<VisualizerStyleId, string> = {
  pixel: 'hero-pixel-9',
  braid: 'hero-braid',
  stitches: 'hero-stitches',
  classicTape: 'hero-classicTape',
};

/** The whole loop's voice: the four lines, one per take. */
export const voice = scriptedVoice(SPEECH, VOICE);

/** Each take's moments and canvases, read once from the timeline. */
const takes = heroVideo.takes.map((take, i) => {
  const start = time(`in${i}`);
  const stop = time(`stop${i}`);
  const live = new LiveVisualizer({ styleId: take.styleId, start, voice, presentation: () => 'tape', seed: SEEDS[take.styleId] });
  return {
    ...take,
    start,
    stop,
    out: time(`out${i}`),
    gone: time(`out${i}.end`),
    live,
    loader: new LoaderVisualizer({ styleId: take.styleId, start: stop, from: live, presentation: 'tape' }),
  };
});

/**
 * Scene state at time t, derived only from the timeline. One take is on screen at
 * a time, and between takes the desktop is empty. Nothing hovers the pill, so its
 * chip and ⋮ stay hidden, as they do while you dictate without touching the mouse.
 */
export function sceneState(t: number) {
  const take = takes.find(k => t >= k.start && t < k.gone);
  if (!take) return null;
  const phase: PillPhase = t < take.stop ? 'recording' : t < take.out ? 'processing' : 'exiting';
  const pill: Omit<RecordingPillProps, 'visualizer'> = {
    phase,
    layout: 'expanded',
    layoutSince: Infinity,
    presence: t < take.out ? { on: true, since: t - take.start } : { on: false, since: t - take.out },
    hover: at(false),
    stopped: { on: t >= take.stop, since: t >= take.stop ? t - take.stop : Infinity },
    seconds: Math.max(0, Math.floor(Math.min(t, take.stop) - take.start)),
    // Polish is on, as in video 01. The chip only shows on hover, which never comes.
    refinementLabel: visualizersVideo.transform.name,
    modelLabel: visualizersVideo.transform.model,
    transformsAvailable: true,
    // A decorative pill: no cursor targets.
    targets: false,
    // The card's float shadow and outline, the same as every hero's, in place of the
    // app's own shadow and border. scene.css clears the border. October 9 and 21, 2026.
    shadow: 'var(--demo-float-shadow)',
  };
  const paletteId: VisualizerPaletteId = take.paletteId;
  return { pill, visualizer: { live: take.live, loader: take.loader, paletteId } };
}

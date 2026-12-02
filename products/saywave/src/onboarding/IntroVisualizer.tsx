import type { ThemeName } from '../vendor/renderer/components/functional/visualizer/visualizerCore.ts';
import type { IntroTapeVisualizer } from '../visualizer/sources.ts';
import { VisualizerCanvas } from '../visualizer/VisualizerCanvas.tsx';

/**
 * Fraction of dictation tape speed for the intro band (GettingStartedPage.tsx).
 * The intro shows the product's own visualizer at rest, so it drifts at roughly
 * an eighth of the pace a take scrolls at.
 */
export const INTRO_TAPE_SPEED = 0.12;

/** The band's size: the window's width by the 128 px `.onboarding-visualizer` slot. */
export const INTRO_BAND = { width: 400, height: 128 } as const;

/**
 * The band under the traffic lights is the real Classic dictation tape, in
 * Infrared, rendered by the app's own visualizer against its deterministic
 * simulated voice loop (IntroVisualizer in GettingStartedPage.tsx). A scene that
 * is only measuring where things sit passes no source and gets the empty band.
 */
export function IntroVisualizer({ source, t, theme }: { source: IntroTapeVisualizer | null; t: number; theme: ThemeName }) {
  return (
    <div className="onboarding-visualizer" aria-hidden="true">
      {source && <VisualizerCanvas className="onboarding-visualizer-canvas" source={source} t={t} paletteId="infrared" theme={theme} />}
    </div>
  );
}

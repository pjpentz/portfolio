import type { CSSProperties } from 'react';
import { DemoStage } from './DemoStage.tsx';
import type { SceneDefinition, Theme } from './scene.ts';
import { usePlayback } from './usePlayback.ts';

/**
 * The visitor-facing player: autoplay when in view, a restrained remaining-time
 * readout, and a play/pause control revealed on hover, focus or pause.
 * Import '@portfolio/demo-engine/player.css' once for its controls.
 */
export function DemoPlayer({ scene, theme, className, style }: { scene: SceneDefinition; theme?: Theme; className?: string; style?: CSSProperties }) {
  const playback = usePlayback({ duration: scene.script.duration, startTime: scene.startTime, staticTime: scene.staticTime });
  const remaining = Math.ceil(playback.remaining);
  return (
    <div ref={playback.ref} className={['demo-player', className].filter(Boolean).join(' ')} data-paused={!playback.playing || undefined} style={style}>
      <DemoStage scene={scene} time={playback.time} theme={theme} hideCursor={playback.resting} />
      <div className="demo-player-controls" data-theme={theme} data-corner={scene.controlsCorner ?? 'bottom-right'}>
        <button type="button" onClick={playback.toggle} aria-label={playback.playing ? `Pause ${scene.title}` : `Play ${scene.title}`}>
          {playback.playing ? (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="2.5" height="9" rx=".75" /><rect x="7.5" y="1.5" width="2.5" height="9" rx=".75" /></svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4c0 .5.5.8 1 .6l6.6-4.2c.4-.3.4-.9 0-1.2L4 1.2c-.5-.3-1 0-1 .6Z" /></svg>
          )}
        </button>
        <span aria-hidden="true">{playback.resting ? 'Paused' : `${remaining}s`}</span>
      </div>
    </div>
  );
}

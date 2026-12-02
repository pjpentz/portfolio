import { caretVisible } from '@portfolio/demo-engine';
import { useDemo } from '@portfolio/demo-engine/react';
import { RecordingPill, SaywaveOverlay, slackVideo } from '@portfolio/ui-saywave';
import { CAPTION, HOME, WORLD } from './script.ts';
import { SlackWindow } from './Slack.tsx';
import { sceneState, voice } from './state.ts';

/**
 * The spoken words, typed as the voice starts each one. Every word keeps its place
 * from the first frame, so the line never shifts while it types. Editorial type
 * on the desktop, outside any app window.
 */
function Caption({ words, ended, opacity }: { words: boolean[]; ended: boolean; opacity: number }) {
  const first = words.findIndex(Boolean);
  return (
    <div className="sx-caption type-lead" style={{ top: CAPTION.top, width: WORLD.width, height: CAPTION.height, opacity }}>
      <span style={{ opacity: first >= 0 ? 1 : 0 }}>“</span>
      {voice.words.map((word, i) => (
        <span key={i} style={{ opacity: words[i] ? 1 : 0 }}>{i > 0 ? ' ' : ''}{word.text}</span>
      ))}
      <span style={{ opacity: ended ? 1 : 0 }}>”</span>
    </div>
  );
}

export function World() {
  const { t, script, probing, theme } = useDemo();
  const state = sceneState(script, t);
  const { visible: pillVisible, ...pill } = state.pill;
  const { composer, caption } = state;
  return (
    <div className="sx-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <SlackWindow composer={{ ...composer, caret: caretVisible(t, composer.caretSince) }} />
      {caption.visible && <Caption {...caption} />}

      {pillVisible && (
        <SaywaveOverlay center={HOME}>
          <RecordingPill {...pill} visualizer={probing ? null : { ...state.visualizer, t, paletteId: slackVideo.setup.paletteId, theme }} />
        </SaywaveOverlay>
      )}
    </div>
  );
}

import { useDemo } from '@portfolio/demo-engine/react';
import { RecordingPill, ReviewWindow, SaywaveOverlay } from '@portfolio/ui-saywave';
import { MailWindow } from './MailWindow.tsx';
import { HOME, REVIEW, WORLD } from './script.ts';
import { RECEDE_DEPTH, sceneState } from './state.ts';

export function World() {
  const { t, script, probing, theme } = useDemo();
  const state = sceneState(script, t);
  const { visible: pillVisible, ...pill } = state.pill;
  const { review } = state;
  const mailOpacity = 1 - RECEDE_DEPTH.mail[theme] * state.mail.receded;
  const mail = <MailWindow key="mail" caret={state.mail.caret} body={state.mail.body} raised={state.mail.raised} opacity={mailOpacity} />;
  const reviewWindow = review.visible && (
    <ReviewWindow
      key="review"
      blocks={review.blocks}
      toolbar={review.toolbar}
      copied={review.copied}
      hover={review.hover}
      pressed={review.pressed}
      copyTooltip={review.tooltip}
      style={{ left: REVIEW.x, top: REVIEW.y, opacity: review.opacity * (1 - RECEDE_DEPTH.review[theme] * review.receded), transform: `scale(${review.scale})` }}
    />
  );
  return (
    <div className="sr-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {/* Drawn in stacking order, so targets on the window behind never sit above the one in front. */}
      {state.mail.front ? [reviewWindow, mail] : [mail, reviewWindow]}

      {pillVisible && (
        <SaywaveOverlay center={HOME}>
          <RecordingPill {...pill} visualizer={probing ? null : { ...state.visualizer, t, theme }} />
        </SaywaveOverlay>
      )}
    </div>
  );
}

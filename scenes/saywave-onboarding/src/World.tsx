import { target, useDemo } from '@portfolio/demo-engine/react';
import { GettingStartedPage, OnboardingWindow, RecordingPill, SaywaveOverlay } from '@portfolio/ui-saywave';
import { DESK, HOME, WINDOW, WORLD } from './script.ts';
import { sceneState } from './state.ts';

export function World() {
  const { t, script, probing, theme } = useDemo();
  const state = sceneState(script, t);
  const { visible: pillVisible, ...pill } = state.pill;
  return (
    <div className="so-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {/* Empty desktop where the cursor waits while the window works without it. */}
      <div className="so-desk" style={{ left: DESK.x - DESK.size / 2, top: DESK.y - DESK.size / 2, width: DESK.size, height: DESK.size }} {...target('desk')} />

      <OnboardingWindow position={WINDOW} height={state.height}>
        <GettingStartedPage {...state.page} intro={probing ? { ...state.intro, source: null } : state.intro} theme={theme} />
      </OnboardingWindow>

      {pillVisible && (
        <SaywaveOverlay center={HOME}>
          <RecordingPill {...pill} visualizer={probing ? null : { ...state.visualizer, t, theme }} />
        </SaywaveOverlay>
      )}
    </div>
  );
}

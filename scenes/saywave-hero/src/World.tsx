import { useDemo } from '@portfolio/demo-engine/react';
import { RecordingPill, SaywaveOverlay } from '@portfolio/ui-saywave';
import { CENTER, WORLD } from './script.ts';
import { sceneState } from './state.ts';

export function World() {
  const { t, probing, theme } = useDemo();
  const state = sceneState(t);
  return (
    <div className="sh-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {state && (
        <SaywaveOverlay center={CENTER}>
          <RecordingPill {...state.pill} visualizer={probing ? null : { ...state.visualizer, t, theme }} />
        </SaywaveOverlay>
      )}
    </div>
  );
}

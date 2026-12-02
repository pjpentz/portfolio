import { caretVisible } from '@portfolio/demo-engine';
import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppearanceMenuContent, MenuPopover, MoreOptionsMenu, RecordingPill, SaywaveOverlay } from '@portfolio/ui-saywave';
import { DESKTOP_SPOT, HOME, TEXT_BOX, WORLD } from './script.ts';
import { sceneState } from './state.ts';

/** The bare text box the dictation lands in: portfolio UI, quiet, with a caret. */
function TextBox({ text, clearing, opacity, caret }: { text: string; clearing: boolean; opacity: number; caret: boolean }) {
  return (
    <div className="sv-textbox type-lead" style={{ left: TEXT_BOX.x, top: TEXT_BOX.y, width: TEXT_BOX.width, height: TEXT_BOX.height }} {...target('textBox', 'iBeam')}>
      {/* While the loop clears it, the text fades out of the flow and the caret waits at the start. */}
      {text && <span className={clearing ? 'sv-clearing' : undefined} style={{ opacity }}>{text}</span>}
      <span className="sv-caret" style={{ opacity: caret ? 1 : 0 }} />
    </div>
  );
}

export function World() {
  const { t, script, probing, theme } = useDemo();
  const state = sceneState(script, t);
  const { visible: pillVisible, ...pill } = state.pill;
  const { menu } = state;
  return (
    <div className="sv-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <TextBox {...state.textBox} caret={caretVisible(t, state.textBox.caretSince)} />
      {/* An empty desktop point: the click outside the menu, and where the cursor rests. */}
      <span className="sv-spot" style={{ left: DESKTOP_SPOT.x - 1, top: DESKTOP_SPOT.y - 1 }} {...target('desktop')} />

      {pillVisible && (
        <SaywaveOverlay center={HOME}>
          <RecordingPill {...pill} visualizer={probing ? null : { ...state.visualizer, t, theme }} />
          {menu && (
            <MenuPopover {...menu}>
              {menu.menu === 'more' ? (
                <MoreOptionsMenu {...state.more} />
              ) : (
                <AppearanceMenuContent {...state.appearance} effectiveTheme={theme} previews={probing ? null : state.appearance.previews} t={t} />
              )}
            </MenuPopover>
          )}
        </SaywaveOverlay>
      )}
    </div>
  );
}

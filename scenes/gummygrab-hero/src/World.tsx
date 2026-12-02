import { target, useDemo } from '@portfolio/demo-engine/react';
import { Popup } from '@portfolio/ui-gummygrab';
import { POPUP_RECT, TOOLBAR, WORLD } from './script.ts';
import { popupAt, presenceAt } from './state.ts';

/** Chrome's toolbar buttons are 28px. */
const BUTTON = 28;

export function World() {
  const { t, script, hovered, pressed } = useDemo();
  const popup = popupAt(script, t);
  const presence = presenceAt(script, t);
  return (
    <div className="ggh-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {/* The toolbar button the unseen hand clicks to open the popup. Never drawn. */}
      <span className="ggh-toolbar" style={{ left: TOOLBAR.x - BUTTON / 2, top: TOOLBAR.y - BUTTON / 2, width: BUTTON, height: BUTTON }} {...target('extension')} />
      {/* It grows out of the corner under the toolbar button, as Chrome anchors it. */}
      {popup && presence && (
        <Popup
          {...popup}
          hovered={hovered}
          checkHover
          pressed={pressed}
          style={{ left: POPUP_RECT.x, top: POPUP_RECT.y, opacity: presence.opacity, transform: `scale(${presence.scale})`, transformOrigin: 'top right' }}
        />
      )}
    </div>
  );
}

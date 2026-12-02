import { clamp } from '@portfolio/demo-engine';
import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { AppShell, MoreMenu, PageView, SidebarView, type Appearance } from '@portfolio/ui-simplepractice-redesign';
import { ASIDE, DROP, GRAB, MENU_BOTTOM, WINDOW } from './script.ts';
import { AT_REST, productState } from './state.ts';

/** Light gray, Patrick's pick: gray rail and second tier, white page. The stage's theme picks the mode. */
const look = (mode: Appearance['mode']): Appearance => ({ mode, nav: 'light-gray', color: 'sun' });

type State = ReturnType<typeof productState>;

export function World() {
  const { t, script, theme, hovered, pressed, cursorAt, probing } = useDemo();
  const state = productState(script, t, { hovered, pressed });

  // While Tasks is held, its row follows the cursor up the list, never past its slot under Calendar.
  const cursor = state.dragging && !probing ? cursorAt(t) : null;
  const drag = cursor ? { id: 'tasks' as const, dy: clamp(cursor.y - GRAB.y, DROP.y - GRAB.y, 0) } : undefined;

  const app = (shown: State, held?: typeof drag) => (
    <AppShell
      appearance={look(theme)}
      {...shown.shell}
      sidebar={<SidebarView page={shown.shell.page} enter={shown.enter} />}
      overlay={shown.more && <MoreMenu bottom={MENU_BOTTOM} drag={held} {...shown.more} />}
    >
      <PageView page={shown.shell.page} enter={shown.enter} />
    </AppShell>
  );

  return (
    <div className="spn-world">
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <div className="spn-app">
          {app(state, drag)}
          {/* The restart: the opening frame fades in over the result, so the rail never visibly loses Tasks. */}
          {state.reset > 0 && !probing && <div className="spn-layer" style={{ opacity: state.reset }}>{app(productState(script, 0, AT_REST))}</div>}
        </div>
      </AppWindow>
      <span className="spn-spot" style={{ left: ASIDE.x - 4, top: ASIDE.y - 4 }} {...target('aside')} />
      <span className="spn-spot" style={{ left: DROP.x - 4, top: DROP.y - 4 }} {...target('drop')} />
      {/* While the row is held, the hand keeps its shape wherever it goes. */}
      {state.surface && <span className="spn-drag" data-layer="2" style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }} {...target('dragging', 'pointingHand')} />}
    </div>
  );
}

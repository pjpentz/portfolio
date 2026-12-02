import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { AccountMenu, AppShell, ClientList, type AccountMenuProps, type AppShellProps, type Appearance } from '@portfolio/ui-simplepractice-redesign';
import { REST, WINDOW } from './script.ts';
import { opening, productState } from './state.ts';

export function World() {
  const { t, script, theme, hovered, pressed, probing } = useDemo();
  const state = productState(script, t, theme, { hovered, pressed });

  const app = (appearance: Appearance, menu: AccountMenuProps | undefined, shell: Partial<AppShellProps> = state.shell) => (
    <AppShell appearance={appearance} page="clients" {...shell} overlay={menu && <AccountMenu {...menu} appearance={appearance} />}>
      <ClientList />
    </AppShell>
  );

  return (
    <div className="spt-world">
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <div className="spt-app">
          {/* A theme change crossfades: the new look fades in over the old one. */}
          {state.fade && !probing ? (
            <>
              {app(state.fade.from, state.menu && { ...state.menu, appearance: state.fade.from })}
              <div className="spt-layer" style={{ opacity: state.fade.progress }}>{app(state.appearance, state.menu)}</div>
            </>
          ) : app(state.appearance, state.menu)}
          {state.reset > 0 && !probing && <div className="spt-layer" style={{ opacity: state.reset }}>{app(opening(theme), undefined, {})}</div>}
        </div>
      </AppWindow>
      <span className="spt-spot" style={{ left: REST.x - 4, top: REST.y - 4 }} {...target('rest')} />
    </div>
  );
}

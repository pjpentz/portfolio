import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { AppShell, beforeScheduling, ClientHeader, ClientTabs, jamie, jamieShareLists, OverviewTab, RightRail, SavingDialog, ShareModal, timelineBeforeScheduling, Toast } from '@portfolio/ui-simplepractice';
import { PAGE, REST, WINDOW } from './script.ts';
import { productState } from './state.ts';

export function World() {
  const { t, script, hovered, pressed, rectOf } = useDemo();
  const state = productState(script, t, hovered);
  // Where the steps sit, so the underline can slide between them. The sheet only moves vertically.
  const span = (name: string) => {
    const rect = rectOf(name);
    return rect ? { x: rect.x - PAGE.x, width: rect.width } : undefined;
  };
  return (
    <div className="mbc-world">
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <AppShell>
          <ClientHeader client={jamie} moment={beforeScheduling} hovered={hovered} pressed={pressed} />
          <ClientTabs active="overview" />
          <OverviewTab moment={beforeScheduling} days={timelineBeforeScheduling} hovered={hovered} />
          <RightRail client={jamie} moment={beforeScheduling} />
          {state.toast > 0 && <Toast message="PHQ-9 scheduled" enter={state.toast} hovered={hovered} />}
          {state.shareOpen && (
            <ShareModal
              client={jamie}
              lists={jamieShareLists}
              {...state.share}
              stepSpans={{ 1: span('step:1'), 2: span('step:2'), 3: span('step:3') }}
              hovered={name => !(state.rowHoverOff && name.startsWith('row:')) && hovered(name)}
              pressed={pressed}
              style={{ transform: `translateY(${(1 - state.shareRise) * 900}px)` }}
            />
          )}
          <SavingDialog title="Scheduling PHQ-9 for Jamie" body="This should only take a few seconds" opacity={state.saving} />
        </AppShell>
      </AppWindow>
      <span className="mbc-spot" style={{ left: REST.x - 4, top: REST.y - 4 }} {...target('rest')} />
    </div>
  );
}

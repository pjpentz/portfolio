import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { afterFirstShare, AppShell, ClientHeader, ClientTabs, jamie, MeasureResultPage, NoteDrawer, OverviewTab, PageLayer, phq9Result, RightRail, ScoringGuide, timelineAfterFirstShare, Toast } from '@portfolio/ui-simplepractice';
import { SPOTS, WINDOW } from './script.ts';
import { productState } from './state.ts';

export function World() {
  const { t, script, hovered, pressed } = useDemo();
  const state = productState(script, t);
  return (
    <div className="mbc-world">
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <AppShell>
          <PageLayer opacity={state.overview} lift={state.overviewLift}>
            <ClientHeader client={jamie} moment={afterFirstShare} hovered={hovered} pressed={pressed} />
            <ClientTabs active="overview" />
            <OverviewTab moment={afterFirstShare} days={timelineAfterFirstShare} hovered={hovered} />
            <RightRail client={jamie} moment={afterFirstShare} />
          </PageLayer>
          <PageLayer opacity={state.results} lift={state.lift}>
            <MeasureResultPage result={phq9Result} {...state.page} hovered={hovered} pressed={pressed} />
          </PageLayer>
          <PageLayer opacity={state.results}>
            <ClientHeader client={jamie} moment={afterFirstShare} variant="record" hovered={hovered} pressed={pressed} />
          </PageLayer>
          {state.results > 0 && state.guide > 0 && <ScoringGuide guide={phq9Result.guide} progress={state.guide} hovered={hovered} />}
          {state.results > 0 && state.note.progress > 0 && <NoteDrawer {...state.note} hovered={hovered} pressed={pressed} />}
          {state.toast > 0 && <Toast message="Notes saved" enter={state.toast} hovered={hovered} />}
        </AppShell>
      </AppWindow>
      {Object.entries(SPOTS).map(([name, p]) => <span key={name} className="mbc-spot" style={{ left: p.x - 4, top: p.y - 4 }} {...target(name)} />)}
    </div>
  );
}

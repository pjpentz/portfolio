import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { AppShell, ClientHeader, ClientTabs, MeasuresTab, OverviewTab, PageLayer, RightRail, asrsChart, fiveMonthsIn, gad7Chart, jamie, timelineFiveMonthsIn, type ChartPoint } from '@portfolio/ui-simplepractice';
import { ABOVE_GAD, PAGE, WINDOW } from './script.ts';
import { productState } from './state.ts';

const CHARTS = [gad7Chart, asrsChart];
/** How far back the charts look at the pointer: its last 0.15s, in 10 samples. */
const TRAIL = { seconds: 0.15, samples: 10 };

export function World() {
  const demo = useDemo();
  const { t, script, probing, hovered, pressed, cursorAt, rectOf } = demo;
  // Where the pointer has been, in page coordinates, so the tooltip can glide and fade.
  const pointer = probing
    ? undefined
    : Array.from({ length: TRAIL.samples }, (_, i): ChartPoint | null => {
        const p = cursorAt(t - (TRAIL.seconds * (TRAIL.samples - 1 - i)) / (TRAIL.samples - 1));
        return p && { x: p.x - PAGE.x, y: p.y - PAGE.y };
      });
  const state = productState(script, t, demo, pointer);
  // Where the tabs sit, so the underline can slide between them.
  const span = (name: string) => {
    const rect = rectOf(name);
    return rect ? { x: rect.x - PAGE.x, width: rect.width } : undefined;
  };
  return (
    <div className="mbc-world">
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <AppShell>
          <ClientHeader client={jamie} moment={fiveMonthsIn} hovered={hovered} pressed={pressed} />
          <ClientTabs {...state.tabs} spans={{ overview: span('tab:overview'), measures: span('tab:measures') }} hovered={hovered} />
          <PageLayer {...state.overviewPage}>
            <OverviewTab moment={fiveMonthsIn} days={timelineFiveMonthsIn} hovered={hovered} />
          </PageLayer>
          <PageLayer {...state.measuresPage}>
            <MeasuresTab charts={CHARTS} {...state.measures} hovered={hovered} />
          </PageLayer>
          <RightRail client={jamie} moment={fiveMonthsIn} />
        </AppShell>
      </AppWindow>
      <span className="mbc-spot" style={{ left: ABOVE_GAD.x - 4, top: ABOVE_GAD.y - 4 }} {...target('aboveGad')} />
    </div>
  );
}

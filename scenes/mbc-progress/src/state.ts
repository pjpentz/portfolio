import { clamp01, spring, type Script } from '@portfolio/demo-engine';
import type { ChartPoint, ClientTabsProps, MeasuresTabProps } from '@portfolio/ui-simplepractice';

const easeOut = spring(4);

type Hover = { hoverAmount: (target: string, fadeIn?: number, fadeOut?: number) => number };

/**
 * The client's chart at time t. Clicking a tab swaps the page under it; the
 * Measures charts draw in once the camera has nearly landed. Everything on
 * the tab after that is hover, as in Patrick's prototype: the tooltip follows
 * the pointer across check-ins, and a legend item focuses its series.
 */
export function productState(s: Script, t: number, { hoverAmount }: Hover, pointer: readonly (ChartPoint | null)[] | undefined) {
  const done = (id: string) => s.done(id, t);
  const onMeasures = done('openMeasures') && !done('openOverview');
  const switching = s.active('tabIn', t) ? 'tabIn' : s.active('tabOut', t) ? 'tabOut' : undefined;
  const p = switching ? s.progress(switching, t) : 1;
  const arriving = easeOut(clamp01((p - 0.2) / 0.8));
  const leaving = 1 - clamp01(p / 0.4);

  const tabs: Pick<ClientTabsProps, 'active' | 'from' | 'progress'> = {
    active: onMeasures ? 'measures' : 'overview',
    from: switching === 'tabIn' ? 'overview' : switching === 'tabOut' ? 'measures' : undefined,
    progress: p,
  };

  const legend = (series: string) => hoverAmount(`legend:asrs:${series}`, 0.15);
  const measures: Pick<MeasuresTabProps, 'pointer' | 'reveal' | 'drawIn' | 'focus'> = {
    pointer,
    // The chart eases its own load animation; 'wipe' draws left to right instead.
    reveal: { gad7: s.progress('drawGad', t), asrs: s.progress('drawAsrs', t) },
    drawIn: 'rise',
    focus: { asrs: { total: legend('total'), partA: legend('partA'), partB: legend('partB') } },
  };

  return {
    tabs,
    measures,
    /** Each tab's page: the one arriving rises 8px into place as the other fades. */
    measuresPage: { opacity: onMeasures ? (switching ? arriving : 1) : switching === 'tabOut' ? leaving : 0, lift: switching === 'tabIn' ? 8 * (1 - easeOut(p)) : 0 },
    overviewPage: { opacity: onMeasures ? (switching ? leaving : 0) : switching === 'tabOut' ? arriving : 1, lift: switching === 'tabOut' ? 8 * (1 - easeOut(p)) : 0 },
  };
}

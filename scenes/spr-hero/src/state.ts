import { clamp01, cubicBezier, smooth } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';
import { ENTER_SECONDS, RISE_SECONDS, WEEK, WEEKS } from '@portfolio/ui-simplepractice-redesign/hero';
import { APP, PAGE_AT, SCHEDULE, script, SIDEBAR_AT, SLIDER, SLIDER_SHOWN } from './script.ts';

/** Each pass ends when the old calendar has covered its week again. */
const ENDS = WEEKS.map((_, i) => script.time(`restore${i}.end`));

const enter = cubicBezier(...motionTokens.easing.enter.value);
const exit = cubicBezier(...motionTokens.easing.exit.value);

/** How the slider shows at t, from SLIDER in script.ts: its opacity, and the handle's scale. */
function sliderAt(t: number) {
  for (const at of [t, t + script.duration]) {
    for (const [from, to] of SLIDER_SHOWN) {
      const coming = clamp01((at - (from - SLIDER.IN)) / SLIDER.IN);
      const going = clamp01((at - to) / SLIDER.OUT);
      if (coming <= 0 || going >= 1) continue;
      if (going > 0) {
        const k = exit(going);
        return { opacity: 1 - k, scale: 1 - (1 - SLIDER.FROM) * 0.5 * k };
      }
      const k = enter(coming);
      return { opacity: k, scale: SLIDER.FROM + (1 - SLIDER.FROM) * k };
    }
  }
  return { opacity: 0, scale: SLIDER.FROM };
}

/**
 * The line fades within this many app pixels of the window's edge, the icon
 * rail's width. Resting on an edge, it read as a second border inside the
 * window's outline, so it melts into the edge as it lands and comes back out
 * as it sets off. The handle still waits at the edge.
 */
const EDGE_FADE = 80;

/**
 * Scene state at time t, derived only from the timeline: which week the
 * redesign shows, where the compare line sits in app pixels (0 shows the old
 * calendar, the app's width shows the redesign), how far the second tier and
 * the calendar page have arrived, and how far each of the week's appointments
 * has risen in, and how the slider shows. The line starts and lands at rest,
 * and fades near the edges, by EDGE_FADE.
 */
export function sceneState(t: number) {
  const found = ENDS.findIndex(end => t < end);
  const pass = found === -1 ? WEEKS.length - 1 : found;
  const line = APP.width * (smooth(script.progress(`reveal${pass}`, t)) - smooth(script.progress(`restore${pass}`, t)));
  const into = t - script.time(`reveal${pass}`);
  const arrive = Object.fromEntries(Object.entries(SCHEDULE[pass] ?? {}).map(([id, start]) => [id, clamp01((into - start) / RISE_SECONDS)]));
  const sidebar = clamp01((into - SIDEBAR_AT) / ENTER_SECONDS);
  const page = clamp01((into - PAGE_AT) / ENTER_SECONDS);
  const slider = sliderAt(t);
  const lineOpacity = slider.opacity * clamp01(Math.min(line, APP.width - line) / EDGE_FADE);
  return { week: WEEKS[pass] ?? WEEK, line, lineOpacity, sidebar, page, arrive, slider };
}

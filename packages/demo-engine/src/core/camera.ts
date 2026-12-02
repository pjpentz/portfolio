import { mix, type Point, type Rect, type Size } from './math.ts';
import type { Script } from './timeline.ts';

/**
 * A camera shot describes what to show, not raw numbers, so one scene frames
 * itself at any card size.
 *  - rect: world region that must stay visible
 *  - scale: preferred zoom, and the most the shot zooms; 1 renders the UI at
 *    100%. Omit it to fit the rect up to 100%, so large cards show the UI at
 *    true size rather than enlarged. The camera only shrinks below it when the
 *    card is too small for the rect.
 *  - align: where the rect sits when the card has room to spare (0..1 per axis)
 *  - pad: card pixels kept clear around the rect
 */
export type Shot = { rect: Rect; scale?: number; align?: Point; pad?: number };
export type Shots = Record<string, Shot>;

/** stage = world * scale + (x, y) */
export type View = { scale: number; x: number; y: number };

export function frameShot(shot: Shot, stage: Size): View {
  const pad = shot.pad ?? 0;
  const fit = Math.min((stage.width - pad * 2) / shot.rect.width, (stage.height - pad * 2) / shot.rect.height);
  const scale = Math.min(shot.scale ?? 1, fit);
  const align = shot.align ?? { x: 0.5, y: 0.5 };
  return {
    scale,
    x: pad + (stage.width - pad * 2 - shot.rect.width * scale) * align.x - shot.rect.x * scale,
    y: pad + (stage.height - pad * 2 - shot.rect.height * scale) * align.y - shot.rect.y * scale,
  };
}

/**
 * Zooms about the single world point both views agree on, so a pullback reads
 * as the camera rising rather than panning. Scale interpolates in log space so
 * the zoom speed looks even.
 */
export function between(a: View, b: View, p: number): View {
  if (Math.abs(a.scale - b.scale) < 1e-4) return { scale: mix(a.scale, b.scale, p), x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) };
  const scale = Math.exp(mix(Math.log(a.scale), Math.log(b.scale), p));
  const axis = (ta: number, tb: number) => {
    const fixed = (tb - ta) / (a.scale - b.scale);
    return fixed * a.scale + ta - fixed * scale;
  };
  return { scale, x: axis(a.x, b.x), y: axis(a.y, b.y) };
}

/** The camera view at t. `moving` is false when resting on a shot. */
export function cameraAt(script: Script, shots: Shots, stage: Size, t: number, initialShot: string): { view: View; moving: boolean; shot: string } {
  const frame = (name: string) => {
    const shot = shots[name];
    if (!shot) throw new Error(`Unknown shot "${name}"`);
    return frameShot(shot, stage);
  };
  let current = { from: frame(initialShot), to: frame(initialShot), start: 0, end: 0, ease: (p: number) => p, shot: initialShot };
  const at = (c: typeof current, time: number) => {
    if (time >= c.end || c.end <= c.start) return c.to;
    return between(c.from, c.to, c.ease((time - c.start) / (c.end - c.start)));
  };
  for (const step of script.ofKind('camera')) {
    if (step.start > t) break;
    current = { from: at(current, step.start), to: frame(step.shot), start: step.start, end: step.end, ease: step.ease, shot: step.shot };
  }
  return { view: at(current, t), moving: t < current.end && t >= current.start, shot: current.shot };
}

// The home headline's pluck. Every line of type is a string of letters: the pointer
// presses the letters near it out of its way, and when it lets go the line rings
// back. With music off the string is tight, so the letters hold together as if
// something tried to pass through them; with music on it rings, and each line
// sounds a note as the pointer meets it. Ported from the lab (apps/site/app/lab).
//
// A spring moves one value toward a target; a string rings because every letter
// pulls on its neighbours. So this simulates the string itself, on animation
// frames, with its tuning in the motion tokens (motionTokens.string). It runs only
// while something moves.

import { motionTokens } from '@portfolio/tokens';

export type Pluck = {
  move: (x: number, y: number) => void;
  leave: () => void;
  /** Measure the letters again, after the words change under the pointer. */
  remeasure: () => void;
  /** The tuning changed (music started or stopped): move again until settled. */
  wake: () => void;
  destroy: () => void;
};

type Line = {
  els: HTMLElement[];
  /** Copies that move with each letter, such as the glow's copy of the type. */
  mirrors: HTMLElement[];
  x: number[];
  cy: number[];
  band: number;
  y: number[];
  v: number[];
  /** Whether the pointer is pressing this line, so each touch sounds once. */
  held: boolean;
};

/**
 * `ringing` is read every frame, so a change of tuning applies at once. `onPluck`
 * hears the moment the pointer meets a line, in step with the letters starting to
 * move: which line (top to bottom), how hard (0–1, from the pointer's speed) and
 * where along the headline (0–1).
 *
 * Lines are `[data-pluck-line]` groups of `[data-pluck]` letters inside `wrap`;
 * groups inside `[data-pluck-mirror]` copy the motion of the line at the same index.
 * Each frame steps the string twice: a letter accelerates toward its neighbours
 * (tension) and its baseline (anchor), slowed by damping and pushed by the pointer.
 */
export function createPluck(wrap: HTMLElement, ringing: () => boolean, onPluck?: (line: number, strength: number, x: number) => void): Pluck {
  let lines: Line[] = [];
  let width = 1;
  const p = { x: 0, y: 0, inside: false, speed: 0, t: 0, moved: false, travelled: false };
  let raf = 0, last = 0;

  const groups = (mirror: boolean) =>
    [...wrap.querySelectorAll<HTMLElement>('[data-pluck-line]')].filter(g => !!g.closest('[data-pluck-mirror]') === mirror);

  const measure = () => {
    const box = wrap.getBoundingClientRect();
    width = box.width || 1;
    const copies = groups(true);
    const before = lines;
    lines = groups(false).map((group, g) => {
      const els = [...group.querySelectorAll<HTMLElement>('[data-pluck]')];
      const mirrors = [...(copies[g]?.querySelectorAll<HTMLElement>('[data-pluck]') ?? [])];
      [...els, ...mirrors].forEach(el => { el.style.transform = ''; });
      const rects = els.map(el => el.getBoundingClientRect());
      return {
        els,
        mirrors,
        // A line keeps its touch across a remeasure, so a settling swap under a resting pointer stays silent.
        held: before[g]?.held ?? false,
        x: rects.map(r => r.left + r.width / 2 - box.left),
        cy: rects.map(r => r.top + r.height / 2 - box.top),
        band: (rects[0]?.height ?? 40) * 0.5,
        y: els.map(() => 0),
        v: els.map(() => 0),
      };
    });
  };

  /** Whether a pointer at (x, y) presses the line: the same test the string's force uses. */
  const touches = (line: Line, x: number, y: number) =>
    line.x.some((lx, i) => {
      const dx = x - lx, dy = y - (line.cy[i] ?? 0);
      const near = Math.exp(-(dx * dx) / (2 * 26 * 26)) * Math.max(0, 1 - Math.abs(dy) / line.band);
      return Math.abs(Math.tanh(dy / 3)) * near > 0.2;
    });

  const rest = () => lines.forEach(line => [...line.els, ...line.mirrors].forEach(el => { el.style.transform = ''; }));
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  const step = (timestamp: number) => {
    raf = 0;
    const dt = Math.min(0.033, (timestamp - (last || timestamp)) / 1000);
    last = timestamp;
    const travelled = p.travelled;
    p.travelled = false;
    const c = (ringing() ? motionTokens.string.ringing : motionTokens.string.tight).value;
    const press = c.depth * (c.anchor + 2 * c.tension);
    let energy = 0, speed = 0;
    lines.forEach((line, index) => {
      const n = line.els.length;
      const force = line.x.map((x, i) => {
        if (!p.inside) return 0;
        const dx = p.x - x, dy = p.y - (line.cy[i] ?? 0);
        const near = Math.exp(-(dx * dx) / (2 * 26 * 26)) * Math.max(0, 1 - Math.abs(dy) / line.band);
        // Away from the pointer: pressed from above, the letters dip; from below, they rise.
        return -Math.tanh(dy / 3) * press * near;
      });
      // A pluck sounds the moment the pointer meets the line, once per touch, and only
      // when the pointer travelled into it. A line that arrives under a still pointer,
      // as the home page does when a visitor comes back to it, presses silently.
      const pressing = force.some(f => Math.abs(f) > press * 0.2);
      if (pressing && !line.held && travelled) onPluck?.(index, Math.min(1, 0.3 + p.speed / 1400), p.x / width);
      line.held = pressing;
      for (let k = 0; k < 2; k++) {
        const h = dt / 2;
        for (let i = 0; i < n; i++) {
          const y = line.y[i] ?? 0, left = line.y[i - 1] ?? 0, right = line.y[i + 1] ?? 0;
          const a = c.tension * (left + right - 2 * y) - c.anchor * y - c.damping * (line.v[i] ?? 0) + (force[i] ?? 0);
          line.v[i] = (line.v[i] ?? 0) + a * h;
        }
        for (let i = 0; i < n; i++) line.y[i] = (line.y[i] ?? 0) + (line.v[i] ?? 0) * h;
      }
      line.els.forEach((el, i) => {
        const y = Math.max(-c.depth * 1.6, Math.min(c.depth * 1.6, line.y[i] ?? 0));
        // The letter leans with the string: the slope between its neighbours, or to its
        // one neighbour at either end, capped so a pressed letter never tips over.
        const a = Math.max(0, i - 1), z = Math.min(n - 1, i + 1);
        const run = (line.x[z] ?? 0) - (line.x[a] ?? 0);
        const slope = run > 0 ? Math.atan(((line.y[z] ?? 0) - (line.y[a] ?? 0)) / run) : 0;
        const lean = Math.max(-0.12, Math.min(0.12, slope * 0.9));
        const transform = `translateY(${y.toFixed(2)}px) rotate(${lean.toFixed(4)}rad)`;
        el.style.transform = transform;
        const mirror = line.mirrors[i];
        if (mirror) mirror.style.transform = transform;
        energy += Math.abs(y) + Math.abs(line.v[i] ?? 0) * 0.02;
        speed += Math.abs(line.v[i] ?? 0);
      });
    });
    const moved = p.moved;
    p.moved = false;
    if (!p.inside && energy <= 0.05) rest();
    // Settled with the pointer gone, or held still against a resting pointer: stop
    // until something moves again.
    else if (!(p.inside && !moved && speed * 0.02 <= 0.01)) raf = requestAnimationFrame(step);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };

  return {
    move(x, y) {
      if (!p.inside && !raf) measure();
      // Arriving, the line already under the pointer is held at once, silently, so
      // however many moves come before the next frame, only a line the pointer
      // moves into sounds.
      if (!p.inside) lines.forEach(line => { line.held = touches(line, x, y); });
      const now = performance.now(), dt = Math.max(8, now - p.t);
      const distance = Math.hypot(x - p.x, y - p.y);
      // Pointer speed in px/s, smoothed a little, for how hard a pluck is.
      p.speed = p.inside ? p.speed * 0.5 + (distance / dt) * 1000 * 0.5 : 0;
      // Real movement only. The first event inside, and the browser's own events
      // when the page changes under a resting pointer, don't count.
      if (p.inside && distance >= 1) p.travelled = true;
      p.t = now;
      p.x = x;
      p.y = y;
      p.inside = true;
      p.moved = true;
      kick();
    },
    leave() { p.inside = false; kick(); },
    // Both count as movement, so the first frame after them steps the string
    // instead of finding it settled against a pointer that hasn't moved.
    remeasure() {
      if (!p.inside) return;
      measure();
      p.moved = true;
      kick();
    },
    wake() {
      p.moved = true;
      kick();
    },
    destroy() {
      stop();
      rest();
    },
  };
}

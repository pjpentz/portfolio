import type { Rect } from '@portfolio/demo-engine';
import { LOOPS, STEPS, type Step } from './data.ts';
import { LOOP_X, NODES, WORLD } from './script.ts';

/** One step as a FigJam shape: who did it, then what they did. */
function Shape({ step, rect }: { step: Step; rect: Rect }) {
  return (
    <div className={`obd-shape obd-${step.tone}`} style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}>
      <b>{step.who}</b>
      <span>{step.did}</span>
    </div>
  );
}

/** A straight connector with an arrowhead at its end; vertical or horizontal. */
function Arrow({ from, to, both }: { from: { x: number; y: number }; to: { x: number; y: number }; both?: boolean }) {
  const x = Math.min(from.x, to.x), y = Math.min(from.y, to.y);
  const w = Math.abs(to.x - from.x), h = Math.abs(to.y - from.y);
  const dir = h > w ? (to.y > from.y ? 'down' : 'up') : to.x > from.x ? 'right' : 'left';
  return <div className={`obd-arrow obd-${dir}${both ? ' obd-both' : ''}`} style={{ left: x - 1, top: y - 1, width: Math.max(2, w), height: Math.max(2, h) }} />;
}

const bottom = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y + r.height });
const top = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y });
const middle = (r: Rect) => r.y + r.height / 2;

/**
 * How Patrick built the simulated practices, as a small FigJam board: who did
 * each step, top to bottom, the reviewer beside the builder, and the way back
 * to the planner when the builder got stuck. Still.
 */
export function World() {
  const n = NODES;
  return (
    <div className="obd-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <div className="obd-canvas" style={{ left: -400, top: -400, width: WORLD.width + 800, height: WORLD.height + 800 }} />
      <Shape step={STEPS.idea} rect={n.idea} />
      <Arrow from={bottom(n.idea)} to={top(n.planner)} />
      <Shape step={STEPS.planner} rect={n.planner} />
      <Arrow from={bottom(n.planner)} to={top(n.builder)} />
      <Shape step={STEPS.builder} rect={n.builder} />
      <Arrow from={{ x: n.builder.x + n.builder.width, y: middle(n.builder) }} to={{ x: n.reviewer.x, y: middle(n.reviewer) }} both />
      <Shape step={STEPS.reviewer} rect={n.reviewer} />
      {/* Stuck: from the builder back up to the planner, on the left. */}
      <div className="obd-loop" style={{ left: LOOP_X, top: middle(n.planner), width: n.planner.x - LOOP_X, height: middle(n.builder) - middle(n.planner) }} />
      <div className="obd-loop-stub" style={{ left: LOOP_X, top: middle(n.builder), width: n.builder.x - LOOP_X }} />
      <span className="obd-label obd-label-side" style={{ left: LOOP_X - 8, top: (middle(n.planner) + middle(n.builder)) / 2 }}>{LOOPS.stuck}</span>
      <Arrow from={bottom(n.builder)} to={top(n.tester)} />
      <Shape step={STEPS.tester} rect={n.tester} />
      <Arrow from={bottom(n.tester)} to={top(n.result)} />
      <Shape step={STEPS.result} rect={n.result} />
    </div>
  );
}

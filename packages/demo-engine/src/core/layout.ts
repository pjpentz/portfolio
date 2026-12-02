import { snapshotAt, type Layout, type Snapshot, type TargetBox } from './cursor.ts';

/** Saved layouts keep a hundredth of a world pixel; finer detail is subpixel noise. */
const round = (n: number) => Math.round(n * 100) / 100;

function roundBox(box: TargetBox): TargetBox {
  const rect = { x: round(box.rect.x), y: round(box.rect.y), width: round(box.rect.width), height: round(box.rect.height) };
  return { rect, ...(box.cursor ? { cursor: box.cursor } : {}), layer: box.layer, ...(box.modal ? { modal: true } : {}) };
}

const sameTargets = (a: Snapshot, b: Snapshot) => JSON.stringify(a.targets) === JSON.stringify(b.targets);

/**
 * A measured layout ready to save with its scene: rounded, with each snapshot that
 * repeats the one before it dropped. snapshotAt() falls back to the earlier one, so
 * nothing the cursor reads changes.
 */
export function compactLayout(layout: Layout): Layout {
  const out: Layout = [];
  for (const snapshot of layout) {
    const targets = Object.fromEntries(Object.entries(snapshot.targets).map(([name, box]) => [name, roundBox(box)]));
    const next = { t: snapshot.t, targets };
    const previous = out.at(-1);
    if (!previous || !sameTargets(previous, next)) out.push(next);
  }
  return out;
}

export type LayoutDrift = {
  /** Target names whose box moved, appeared or disappeared at some moment. */
  changed: string[];
  /** The largest edge movement in world pixels, and where. Infinity when a target is missing on one side. */
  worst: { target: string; t: number; px: number } | null;
};

/**
 * Compares a saved layout with a fresh measurement at every snapshot time of
 * either one. Moves up to `tolerance` world pixels are ignored, since browsers
 * lay out text a fraction of a pixel differently.
 */
export function layoutDrift(saved: Layout, measured: Layout, tolerance = 0.5): LayoutDrift {
  const times = [...new Set([...saved, ...measured].map(s => s.t))].sort((a, b) => a - b);
  const changed = new Set<string>();
  let worst: LayoutDrift['worst'] = null;
  for (const t of times) {
    const a = saved.length ? snapshotAt(saved, t).targets : {};
    const b = measured.length ? snapshotAt(measured, t).targets : {};
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const px = boxDistance(a[name], b[name]);
      if (px <= tolerance) continue;
      changed.add(name);
      if (!worst || px > worst.px) worst = { target: name, t, px };
    }
  }
  return { changed: [...changed], worst };
}

function boxDistance(a: TargetBox | undefined, b: TargetBox | undefined): number {
  if (!a && !b) return 0;
  if (!a || !b) return Infinity;
  if (a.cursor !== b.cursor || a.layer !== b.layer || Boolean(a.modal) !== Boolean(b.modal)) return Infinity;
  const left = Math.abs(a.rect.x - b.rect.x);
  const top = Math.abs(a.rect.y - b.rect.y);
  const right = Math.abs(a.rect.x + a.rect.width - (b.rect.x + b.rect.width));
  const bottom = Math.abs(a.rect.y + a.rect.height - (b.rect.y + b.rect.height));
  return Math.max(left, top, right, bottom);
}

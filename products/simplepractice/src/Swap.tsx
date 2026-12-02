import type { ReactNode } from 'react';
import { clamp01, cubicBezier } from '@portfolio/demo-engine';
import { motionTokens } from '@portfolio/tokens';

const enter = cubicBezier(...motionTokens.easing.enter.value);
const exit = cubicBezier(...motionTokens.easing.exit.value);

/** How far the old and new copies have gone at p. The old one leaves in the first 55% and the new one arrives in the last 55%, so they barely overlap. */
export function swapAmounts(p: number) {
  return { out: exit(clamp01(p / 0.55)), in: enter(clamp01((p - 0.45) / 0.55)) };
}

/**
 * Text that changes in place, as the MBC videos change a value: the old copy
 * rises 8px and fades as the new one rises into its place. Both share one grid
 * cell, so the box keeps the wider of the two and neither shifts. At rest it
 * renders the text alone.
 */
export function Swap({ from, to, p, align = 'start', column = false }: { from: ReactNode; to: ReactNode; p: number; align?: 'start' | 'center'; column?: boolean }) {
  if (p >= 1 || from === to) return <>{to}</>;
  if (p <= 0) return <>{from}</>;
  const { out, in: arrive } = swapAmounts(p);
  return (
    <span className="sp-swap" style={{ justifyItems: align }} data-column={column || undefined}>
      {out < 1 && <span style={{ opacity: 1 - out, transform: `translateY(${-8 * out}px)` }}>{from}</span>}
      {arrive > 0 && <span style={{ opacity: arrive, transform: `translateY(${8 * (1 - arrive)}px)` }}>{to}</span>}
    </span>
  );
}

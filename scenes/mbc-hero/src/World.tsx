import { useDemo } from '@portfolio/demo-engine/react';
import { ScoreCard, Swap } from '@portfolio/ui-simplepractice';
import { CARD, WORLD } from './script.ts';
import { cardAt } from './state.ts';

/** The AUDIT score card alone, floating on the demo card. */
export function World() {
  const { t } = useDemo();
  const { summary, gauge, subscales, scale } = cardAt(t);
  return (
    <div className="mh-world sp-float" style={{ width: WORLD.width, height: WORLD.height }}>
      <ScoreCard
        summary={summary}
        staged={{ gauge: { ...gauge, label: <Swap {...gauge.label} align="center" /> }, subscales }}
        style={{ left: CARD.x, top: CARD.y, transform: `scale(${scale})` }}
      />
    </div>
  );
}

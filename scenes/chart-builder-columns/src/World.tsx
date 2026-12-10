import { DataWizard } from '@portfolio/ui-chart-builder';
import { SCROLL, WIZARD, WORLD } from './script.ts';

/** The wizard's Column config step on its own, floating on the card like the chart cards in the next still. */
export function World() {
  return (
    <div className="cbs-world" style={{ position: 'relative', width: WORLD.width, height: WORLD.height }}>
      <DataWizard
        step="columns"
        scroll={SCROLL}
        style={{ left: WIZARD.x, top: WIZARD.y, width: WIZARD.width, height: WIZARD.height, boxShadow: 'var(--demo-float-shadow)' }}
      />
    </div>
  );
}

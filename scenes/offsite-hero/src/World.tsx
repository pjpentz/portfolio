import { useDemo } from '@portfolio/demo-engine/react';
import { Cover, GROUND_NIGHT, offsiteTrip } from '@portfolio/ui-offsite';
import { COVER, WORLD } from './script.ts';
import { coverAt } from './state.ts';

const GROUND_DAY = '#9BE8A8';

/** The itinerary's cover alone, floating on the demo card like a page. */
export function World() {
  const { t, theme } = useDemo();
  const art = coverAt(t, theme === 'dark');
  return (
    <div className="oh-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <div className="oh-page" style={{ left: COVER.x, top: COVER.y, width: COVER.width, height: COVER.height, background: art.night ? GROUND_NIGHT : GROUND_DAY }}>
        {/* No cursor in the hero, so the cover carries no targets. */}
        <Cover {...offsiteTrip} {...art} targets={false} width={COVER.width} />
      </div>
    </div>
  );
}

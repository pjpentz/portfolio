import { useDemo } from '@portfolio/demo-engine/react';
import { Cover, GROUND_NIGHT, mixHex, offsiteTrip } from '@portfolio/ui-offsite';
import type { CSSProperties } from 'react';
import { COVER, WORLD } from './script.ts';
import { eggsAt } from './state.ts';

const GROUND_DAY = '#9BE8A8';
/** The sky by day and by night, as the itinerary sets them on the cover whatever the page's theme. */
const DAY_SKY = { ['--os-hero-bg' as string]: '#123333' } as CSSProperties;
const NIGHT_SKY = { ['--os-hero-bg' as string]: '#0b1c26' } as CSSProperties;

/**
 * The itinerary's cover on the demo card, its Easter eggs tapped one by one.
 * While the sky turns, a night copy of the cover fades in over the day one.
 */
export function World() {
  const { t, theme } = useDemo();
  const { day, night, sky } = eggsAt(t, theme === 'dark');
  return (
    <div className="oe-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <div className="oe-page" style={{ left: COVER.x, top: COVER.y, width: COVER.width, height: COVER.height, background: mixHex(GROUND_DAY, GROUND_NIGHT, sky.night) }}>
        <Cover {...offsiteTrip} {...day} width={COVER.width} style={DAY_SKY} />
        {sky.night > 0 ? (
          <div className="oe-night" style={{ opacity: sky.night }}>
            <Cover {...offsiteTrip} {...night} width={COVER.width} style={NIGHT_SKY} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

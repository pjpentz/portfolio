import { target, useDemo } from "@portfolio/demo-engine/react";
import { Cover, GuideDay, GuideNav, guideDays, guideNav, offsiteTrip } from '@portfolio/ui-offsite';
import { BEZEL, COVER_HEIGHT, NAV_HEIGHT, SCREEN, STATUS, WORLD } from './script.ts';
import { artAt, scrollAt } from './state.ts';

/** The itinerary on a phone: the cover, the section pills that stick under it, and the days. */
export function World() {
  const { t, theme, pressed } = useDemo();
  const night = theme === 'dark';
  const scroll = scrollAt(t);
  const art = artAt(t, night);
  const navTop = Math.max(STATUS + COVER_HEIGHT - scroll, STATUS);
  return (
    <div className="og-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <span {...target("rest")} className="og-rest" style={{ left: SCREEN.x + SCREEN.width + 60, top: SCREEN.y + 220 }} />
      <div className="og-phone" style={{ left: SCREEN.x - BEZEL, top: SCREEN.y - BEZEL, width: SCREEN.width + 2 * BEZEL, height: SCREEN.height + 2 * BEZEL, padding: BEZEL }}>
        <div className="og-screen os-page" style={{ width: SCREEN.width, height: SCREEN.height }}>
          {/* The cap and the cover's sky behind the scroll's top, so no seam of the white page shows between them. */}
          <div className="og-scroll" style={{ transform: `translateY(${(-scroll).toFixed(2)}px)`, ['--og-sky-end' as string]: `${STATUS + COVER_HEIGHT}px` }}>
            <div className="og-cap" style={{ height: STATUS }} />
            <Cover {...offsiteTrip} {...art} width={SCREEN.width} compact pressedDay={pressed('day1') ? 1 : undefined} />
            <div style={{ height: NAV_HEIGHT }} />
            {guideDays.map(day => <GuideDay key={day.id} day={day} now={day.id === 'tue' ? 7 : undefined} />)}
            <div style={{ height: 120 }} />
          </div>
          <GuideNav items={guideNav} current={scroll > 900 ? 'Tue' : undefined} style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${navTop.toFixed(2)}px)` }} />
          {/* 2 px over the pills, so no hairline of the page shows between them when the camera zooms. */}
          <div className={scroll < COVER_HEIGHT ? 'og-status og-light' : 'og-status'} style={{ height: STATUS + 2 }}>
            <span>2:21</span>
            <StatusIcons />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The phone's status icons, as iOS draws them: cell bars, Wi-Fi and a full battery. */
function StatusIcons() {
  return (
    <span className="og-status-icons" aria-hidden="true">
      <svg width="18" height="12" viewBox="0 0 18 12">
        <rect x="0" y="7.5" width="3" height="4.5" rx="1" />
        <rect x="5" y="5" width="3" height="7" rx="1" />
        <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
        <rect x="15" y="0" width="3" height="12" rx="1" />
      </svg>
      {/* Wi-Fi as iOS draws it: a fan of three bands from one point, with soft corners. */}
      <svg width="16" height="12" viewBox="0 0 16 12" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round">
        <path d="M8 11.3L6.02 9.32A2.8 2.8 0 0 1 9.98 9.32ZM3.33 6.63A6.6 6.6 0 0 1 12.67 6.63L11.46 7.84A4.9 4.9 0 0 0 4.54 7.84ZM0.58 3.88A10.5 10.5 0 0 1 15.42 3.88L14.15 5.15A8.7 8.7 0 0 0 1.85 5.15Z" />
      </svg>
      <svg width="27" height="13" viewBox="0 0 27 13">
        <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.4" />
        <rect x="2" y="2" width="20" height="9" rx="2" />
        <path d="M25 4.5v4a2 2 0 0 0 0-4Z" fillOpacity="0.4" />
      </svg>
    </span>
  );
}

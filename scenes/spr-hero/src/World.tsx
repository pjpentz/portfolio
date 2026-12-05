import { useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import { AppShell, Calendar, DEFAULT_APPEARANCE, Entering, SidebarView } from '@portfolio/ui-simplepractice-redesign/hero';
import { OldCalendar } from './OldCalendar.tsx';
import { APP, HANDLE_Y, WINDOW } from './script.ts';
import { sceneState } from './state.ts';

const OLD = new URL('./assets/old-calendar.avif', import.meta.url).href;

export function World() {
  const { t, theme } = useDemo();
  const { week, line, lineOpacity, sidebar, page, arrive, slider } = sceneState(t);

  return (
    <div className="sph-world">
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <div className="sph-app">
          {/* The redesign in the site's mode. Before it: Patrick's real screenshot in light,
              and the same screen recreated from the product's own dark ramps in dark. */}
          <AppShell appearance={{ ...DEFAULT_APPEARANCE, mode: theme }} page="calendar" sidebar={<SidebarView page="calendar" week={week} enter={sidebar} />}>
            <Entering enter={page}>
              <Calendar week={week} arrive={arrive} />
            </Entering>
          </AppShell>
          <div className="sph-old" style={{ clipPath: `inset(0 0 0 ${line}px)` }}>
            {theme === 'dark' ? <OldCalendar screenshot={OLD} /> : (
              <>
                <img src={OLD} alt="" width={1440} height={969} />
                <span className="sph-old-help" style={{ backgroundImage: `url(${OLD})` }} />
              </>
            )}
          </div>
          <span className="sph-line" style={{ opacity: lineOpacity, transform: `translateX(${line - 1}px)` }} />
        </div>
      </AppWindow>
      <span className="sph-handle" style={{ left: APP.x - 20, top: HANDLE_Y - 20, opacity: slider.opacity, transform: `translateX(${line}px) scale(${slider.scale})` }}>
        <svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M6 1.5L1.5 6L6 10.5M14 1.5L18.5 6L14 10.5" /></svg>
      </span>
    </div>
  );
}

import { memo } from 'react';
import { clamp01 } from '@portfolio/demo-engine';
import { useDemo } from '@portfolio/demo-engine/react';
import { AppShell, ClientList, type Mode, type NavStyle, type ThemeColor } from '@portfolio/ui-simplepractice-redesign';
import { GRID, tileRect } from './script.ts';

/** A tile only re-renders when its mode changes; the camera does the moving. */
const Tile = memo(function Tile({ color, nav, mode }: { color: ThemeColor; nav: NavStyle; mode: Mode }) {
  return (
    <AppShell appearance={{ color, nav, mode }} page="clients">
      <ClientList />
    </AppShell>
  );
});

export function World() {
  const { t, script, probing } = useDemo();
  if (probing) return <div className="sptg-world" />;
  const sweep = script.progress('dark', t);
  const back = script.done('light', t) ? 1 : script.progress('light', t);
  const rows = GRID.rows.length;
  const columns = GRID.columns.length;
  return (
    <div className="sptg-world">
      {GRID.rows.map((color, r) =>
        GRID.columns.map((nav, c) => {
          const rect = tileRect(color, nav);
          // Each tile's own 0..1 through the diagonal sweep, with a short crossfade.
          const at = (r + c) / (rows + columns - 2);
          const dark = clamp01((sweep * 1.25 - at) / 0.25);
          // At the end only the screen in view turns back; the rest are off camera.
          const home = color === 'sun' && nav === 'light-gray';
          const light = home ? back : script.done('light', t) ? 1 : 0;
          const amount = dark * (1 - light);
          return (
            <div key={`${color}-${nav}`} className="sptg-tile" style={{ left: rect.x, top: rect.y }}>
              <Tile color={color} nav={nav} mode="light" />
              {amount > 0 && (
                <div className="sptg-layer" style={{ opacity: amount }}>
                  <Tile color={color} nav={nav} mode="dark" />
                </div>
              )}
            </div>
          );
        }),
      )}
    </div>
  );
}

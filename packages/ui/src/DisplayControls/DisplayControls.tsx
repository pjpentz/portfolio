import { useEffect, useRef } from 'react';
import { DisplayControl } from '../DisplayControl/DisplayControl.tsx';
import { setDisplayControlsInView, useDisplayControlsInView } from '../music/useMusic.ts';
import { MusicControl } from '../MusicControl/MusicControl.tsx';
import { useDisplaySettings } from '../settings/DisplaySettings.tsx';
import { useTypeface } from './useTypeface.tsx';
import './display-controls.css';

/**
 * Theme, Typeface and Music under the home headline. Figma's third control, Mood,
 * waits in the lab; Music took its place on October 8, 2026, and became one button
 * that opens into a small player on October 29, when Typeface came back. While these
 * are out of view, the display rail offers the same controls anywhere on the page.
 */
export function DisplayControls() {
  const settings = useDisplaySettings();
  const typeface = useTypeface();
  const inView = useDisplayControlsInView();
  const group = useRef<HTMLDivElement>(null);

  // The rail steps in while these are out of view.
  useEffect(() => {
    const element = group.current;
    if (!element) return;
    // Behind the header counts as out of view: they can't be clicked there.
    const header = getComputedStyle(document.documentElement).getPropertyValue('--layout-header-height').trim() || '0px';
    const observer = new IntersectionObserver(([entry]) => setDisplayControlsInView(entry?.isIntersecting ?? false), { rootMargin: `-${header} 0px 0px 0px` });
    observer.observe(element);
    return () => {
      observer.disconnect();
      setDisplayControlsInView(false);
    };
  }, []);

  return (
    <div ref={group} className="display-controls" role="group" aria-label="Display settings">
      <DisplayControl icon="sun" label="Dark theme" tooltip="Theme" aria-pressed={settings.resolvedTheme === 'dark'} onClick={settings.toggleTheme} />
      <DisplayControl text="Aa" label="Typeface" tooltip="Typeface" aria-describedby={typeface.describedBy} onClick={typeface.onClick} />
      <MusicControl place="hero" shown={inView} />
      {typeface.extras}
    </div>
  );
}

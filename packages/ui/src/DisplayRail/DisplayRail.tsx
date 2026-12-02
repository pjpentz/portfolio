import { useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react';
import { useChrome, useRoomInView } from '../behaviors/useChrome.ts';
import { useMediaQuery } from '../behaviors/useMediaQuery.ts';
import { IconButton } from '../IconButton/IconButton.tsx';
import { useDisplayControlsInView, useMusic } from '../music/useMusic.ts';
import { MusicControl } from '../MusicControl/MusicControl.tsx';
import { useDisplaySettings } from '../settings/DisplaySettings.tsx';
import { useTypeface } from '../DisplayControls/useTypeface.tsx';
import { useHandoff } from './useHandoff.ts';
import './display-rail.css';

/**
 * Theme, Typeface and Music from anywhere on a page 1024 px and wider: a quiet
 * stack of 40 px buttons with 16 px icons in the bottom left corner, 16 px in, with
 * tooltips to the right (Patrick, November 25, 2026: 40, so it's found).
 * Narrower, the header's menu holds them (SiteMenu), since here they would sit over
 * the work (Patrick, November 3, 2026). It waits while the home hero's own controls
 * are in view, so there's never two at once, except while music plays and the sun
 * travels from the hero's Music button into the rail's (useHandoff), when the rail
 * comes to meet it. Over the After hours room it takes the
 * room's dark look (Patrick, October 30, 2026). Where the page is narrow enough for
 * it to sit over the content, it also waits at the top of the page, so it never
 * covers the opening, and appears as soon as the visitor scrolls down. Then it stays
 * while they read, unlike the header (Patrick, October 21, 2026). Keyboard focus
 * always shows it.
 */
export function DisplayRail() {
  const settings = useDisplaySettings();
  const typeface = useTypeface();
  const { on: playing } = useMusic();
  const heroControls = useDisplayControlsInView();
  const room = useRoomInView();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const rail = useRef<HTMLDivElement>(null);
  const overRoom = useOverRoom(rail, room && desktop);
  const { top } = useChrome();
  // Until the page has measured whether the hero's controls are on screen, it waits,
  // so the home page never flashes two sets.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setReady(true)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, []);
  // The sun's handoff into the corner brings the rail on screen with it, while the hero's controls are still in view (useHandoff).
  const [holding, setHolding] = useState(false);
  const away = (heroControls && !holding) || !ready;
  // On screen as display-rail.css shows it: the top of the page puts it away only
  // where it's narrow (under 1200 px), and never while focus is inside.
  const narrow = useMediaQuery('(max-width: 1199px)');
  const [focused, setFocused] = useState(false);
  const visible = desktop && !away && (!top || !narrow || focused);
  // With music on, the sun travels from the hero's Music button into the rail's (useHandoff).
  useHandoff(rail, visible, desktop && playing, setHolding, heroControls);
  const blur = (e: FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); };
  return (
    <div
      ref={rail}
      className="display-rail"
      role="group"
      aria-label="Display settings"
      data-theme={overRoom ? 'dark' : undefined}
      data-over-room={overRoom || undefined}
      data-top={top || undefined}
      inert={away || undefined}
      data-away={away || undefined}
      onFocus={() => setFocused(true)}
      onBlur={blur}
    >
      <IconButton icon="sun" label="Dark theme" tooltip="Theme" tooltipSide="right" aria-pressed={settings.resolvedTheme === 'dark'} onClick={settings.toggleTheme} />
      <IconButton art={<span className="type-mono-sm">Aa</span>} label="Typeface" tooltip="Typeface" tooltipSide="right" aria-describedby={typeface.describedBy} onClick={typeface.onClick} />
      {/* Hidden away, it closes and its light isn't drawn. */}
      <MusicControl place="rail" shown={visible} drawn={desktop} />
      {typeface.extras}
    </div>
  );
}

/**
 * Whether the rail sits over the After hours room: once the edge where the page
 * ends (AfterHoursRoom) has risen above the rail's middle. Read on every scroll
 * frame while the room shows at all.
 */
function useOverRoom(rail: RefObject<HTMLElement | null>, active: boolean) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const edge = document.querySelector('.after-hours-edge');
    if (!active || !edge) {
      setOver(false);
      return;
    }
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = rail.current?.getBoundingClientRect();
      if (box) setOver(edge.getBoundingClientRect().top < box.top + box.height / 2);
    };
    const queue = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
    };
  }, [rail, active]);
  return over;
}

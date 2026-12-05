import { motionTokens } from '@portfolio/tokens';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { useLoadingDelay } from '../behaviors/useLoadingDelay.ts';
import { OUTLINE_ARC } from '../behaviors/outlineArc.ts';
import { useTooltip } from '../behaviors/useTooltip.ts';
import { Icon } from '../Icon/Icon.tsx';
import { ICONS } from '../Icon/paths.ts';
import { music } from '../music/music.ts';
import { useMusic, useNowPlaying } from '../music/useMusic.ts';
import { Tooltip } from '../Tooltip/Tooltip.tsx';
import { MusicSun } from './MusicSun.tsx';
import '../behaviors/pressable.css';
import './music-control.css';

/** Where the control sits: in the home hero's row, as a display control, or as an icon button in the display rail or the header. */
export type MusicPlace = 'hero' | 'rail';

export type MusicControlProps = {
  place: MusicPlace;
  /** False while the control is put away (the rail waiting, the hero scrolled off): its sun isn't drawn. */
  shown?: boolean;
  /**
   * False where the control can't appear at this width at all (the rail on a phone,
   * the header's menu on a desktop): it makes no sun, so no WebGL canvas waits behind it.
   */
  drawn?: boolean;
  /** Where an icon button's tooltip sits: to the right in the rail's stack, below in the header. */
  tooltipSide?: 'right' | 'bottom';
};

/**
 * Music, the third display control: one button that plays and pauses the site's
 * music, a short playlist that loops (the site gives it to the music engine with
 * music.setLibrary). At rest it's a note; while music plays it's pause, inside a sun
 * that rises on the horizon and moves with the music (MusicSun), under a thin frost.
 * On a slow connection, if the first song hasn't made a sound by the loadingDelay
 * token, an arc goes round the button until it does.
 *
 * It's one button, so there's nothing to learn and nothing to choose.
 */
export function MusicControl({ place, shown = true, drawn = true, tooltipSide }: MusicControlProps) {
  const { on } = useMusic();
  // Pressed, but the first track hasn't made a sound yet: the sun waits low.
  const nowPlaying = useNowPlaying();
  const waiting = on && (nowPlaying?.loading ?? false);
  // Still waiting after the loadingDelay token: the button says the song is loading.
  const loading = useLoadingDelay(waiting);
  // The sun, once music has played: kept, paused or put away, as long as the control
  // is on the page, since tearing a WebGL canvas down flashes.
  const [played, setPlayed] = useState(on);
  useEffect(() => { if (on) setPlayed(true); }, [on]);

  // The site's playlist is Lo-fi's, even if the lab chose another genre.
  useEffect(() => {
    if (music.chosen !== 'lofi') music.setGenre('lofi');
  }, []);

  return (
    <MusicControlView
      place={place}
      on={on}
      lit={on}
      loading={loading}
      tooltips
      tooltipSide={tooltipSide}
      onToggle={() => music.click(!music.on)}
      onWarm={() => music.warm()}
      sun={played && drawn && <MusicSun on={on} waiting={waiting} shown={shown} />}
    />
  );
}

export type MusicControlViewProps = {
  place: MusicPlace;
  on: boolean;
  /** Music is playing: the frame takes the frost, and the sun draws its outline. */
  lit?: boolean;
  /**
   * Pressed, and the first song still hasn't made a sound after the loadingDelay
   * token: an arc in the sun's colour goes round the outline, and the tooltip says
   * "Loading song" where it would say "Pause".
   */
  loading?: boolean;
  /** Show the tooltip; the studio's still states leave it out. */
  tooltips?: boolean;
  /** Where an icon button's tooltip sits; to the right by default, as in the rail. */
  tooltipSide?: 'right' | 'bottom';
  buttonRef?: Ref<HTMLButtonElement>;
  onToggle?: () => void;
  /** A hover, focus or press on the button, before the click: the music can start fetching. */
  onWarm?: () => void;
  /** Draws the button hovered, for the studio's states board. */
  hovered?: boolean;
  /** MusicSun, under the frame and reaching past it. */
  sun?: ReactNode;
};

/**
 * The control drawn from props, so the studio can show every moment of it still.
 * The frame under the button holds the frost over the sun and the outline over both,
 * and the loading arc on the outline, so the sun stays crisp at the edge and the icon
 * sits on top.
 */
export function MusicControlView({ place, on, lit = false, loading = false, tooltips = false, tooltipSide = 'right', buttonRef, onToggle, onWarm, hovered = false, sun }: MusicControlViewProps) {
  const tip = useTooltip();
  // In the rail the tooltip sits to the right, as Theme's and Typeface's do; in the hero, above.
  const side = place === 'rail' ? tooltipSide : undefined;
  const settling = useSunDown(lit);
  return (
    <span className="music-control" data-place={place} data-lit={lit || undefined} data-settling={settling || undefined} data-loading={loading || undefined}>
      {sun}
      <span className="music-frame" aria-hidden="true">
        <span className="music-pane" />
        <span className={`${OUTLINE_ARC} music-arc`} />
      </span>
      <button
        ref={buttonRef}
        type="button"
        className={`${place === 'hero' ? 'display-control' : 'icon-button'} music-toggle pressable`}
        aria-label="Music"
        aria-pressed={on}
        data-state={hovered ? 'hover' : undefined}
        onClick={onToggle}
        onPointerDown={onWarm}
        {...tip.triggerProps({ onPointerEnter: onWarm, onFocus: onWarm })}
      >
        {/* The note says what the button is; its tooltip carries the play (Patrick, October 29, 2026). */}
        {on ? <PauseOnSun /> : <Icon name="music" />}
        {tooltips && <Tooltip label={on ? (loading ? 'Loading song' : 'Pause') : 'Play music'} icon={on ? undefined : 'play'} open={tip.open} side={side} />}
      </button>
    </span>
  );
}

/** The pause's two bars, outer edges, for filling. */
const BARS = [
  'M3.375 3.334C3.375 2.62 3.954 2.042 4.667 2.042H6C6.713 2.042 7.292 2.62 7.292 3.334V12.667C7.292 13.38 6.713 13.959 6 13.959H4.667C3.954 13.959 3.375 13.38 3.375 12.667Z',
  'M8.708 3.334C8.708 2.62 9.287 2.042 10 2.042H11.333C12.047 2.042 12.625 2.62 12.625 3.334V12.667C12.625 13.38 12.047 13.959 11.333 13.959H10C9.287 13.959 8.708 13.38 8.708 12.667Z',
];

/**
 * The pause over the sun: the outline icon as drawn, its bars filled with the page's
 * colour, so the sun never shows through it.
 */
function PauseOnSun() {
  return (
    <svg className="icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {BARS.map(d => <path key={d} d={d} fill="var(--color-surface-page)" />)}
      {ICONS.pause.map(path => <path key={path.d} d={path.d} fill="currentColor" />)}
    </svg>
  );
}

/**
 * True while the sun goes down after a pause (motion token sunDown). Paused with a
 * click, the pointer is still on the button, and its hover fill would cover the sun
 * as it fades, so the hover waits until it's down (Patrick, December 1, 2026). Set
 * before paint, so the fill never shows for a frame. With reduced motion the sun goes
 * out at once and nothing waits.
 */
function useSunDown(lit: boolean) {
  const [settling, setSettling] = useState(false);
  const was = useRef(lit);
  useLayoutEffect(() => {
    const paused = was.current && !lit;
    was.current = lit;
    if (!paused || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSettling(false);
      return;
    }
    setSettling(true);
    const done = setTimeout(() => setSettling(false), motionTokens.duration.sunDown.value);
    return () => clearTimeout(done);
  }, [lit]);
  return settling;
}

import { useEffect, useRef } from 'react';
import { channelName, CHANNELS, GENRE_NAMES, Icon, IconButton, isChannel, music, useMusic, useMusicGenre, useNowPlaying } from '@portfolio/ui';
import { Segments } from '../Segments.tsx';
import '../segments.css';

/** Seconds before a track's mix point that "Hear the mix" jumps to. The crossfade takes the last four. */
const BEFORE_MIX = 10;

/**
 * Patrick's transport, in the studio's header: the channel to audition, what's
 * playing and where, back, play or pause, next, and a jump to just before the mix
 * into the next track, to hear how two tracks blend without waiting for it. The site
 * plays only its playlist, as Lo-fi's; visitors get only the one button.
 */
export function StudioTransport() {
  const { on } = useMusic();
  const genre = useMusicGenre();
  const now = useNowPlaying();
  const where = useRef<HTMLSpanElement>(null);
  const channel = isChannel(genre) ? genre : 'lofi';
  const recorded = on && music.recorded;

  // The place in the track, kept current while music plays.
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const tick = () => {
      const p = music.position();
      if (where.current) where.current.textContent = p ? `${p.index + 1} of ${p.count} · ${clock(p.time)} / ${clock(p.end)}` : '';
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on]);

  const title = now && now.genre === channel ? now.track.title : on ? 'Synthesized' : 'Not playing';
  const mix = () => {
    const p = music.position();
    if (p) music.seek(Math.max(p.start, p.end - BEFORE_MIX));
  };

  return (
    <div className="ms-transport" role="group" aria-label="Studio player">
      <Segments label="Channel" value={channel} options={CHANNELS.map(c => [c, channelName(c)])} onChange={c => music.setGenre(c)} />
      <IconButton art={<SkipIcon back />} label="Previous track" tooltip={false} disabled={!recorded} onClick={() => music.skip(-1)} />
      <IconButton art={<Icon name={on ? 'pause' : 'play'} />} label={on ? 'Pause' : 'Play'} tooltip={false} onClick={() => music.click(!music.on)} />
      <IconButton art={<SkipIcon />} label="Next track" tooltip={false} disabled={!recorded} onClick={() => music.skip(1)} />
      <button type="button" className="segment type-label-sm" disabled={!recorded} onClick={mix}>Hear the mix</button>
      <span className="type-label-sm ms-now">
        <span>{GENRE_NAMES[channel]} · {title}</span>
        <span ref={where} className="ms-muted" />
      </span>
    </div>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Next song, or the one before (`back`): the play triangle against a bar, in the icon set's 1.25px line. */
function SkipIcon({ back = false }: { back?: boolean }) {
  return (
    <svg className="icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" style={back ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M3.4 3.7v8.6c0 .5.5.8.9.5l6.3-4.3c.4-.2.4-.8 0-1L4.3 3.2c-.4-.3-.9 0-.9.5Z" />
      <path d="M12.9 3.2v9.6" />
    </svg>
  );
}

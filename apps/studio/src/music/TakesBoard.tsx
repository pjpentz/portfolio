import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { channelName, CHANNELS, Icon, music } from '@portfolio/ui';
import { entryFile, takeName, type Pick, type Picks, type Sets, type Take } from './library.ts';
import '../segments.css';

/** Takes play at the player's level, so a louder take never wins on loudness alone. */
const TARGET_LUFS = -17;

/**
 * Every take ElevenLabs made, by channel, to keep or cut by ear. One plays at a time,
 * turned to the player's loudness, and stops the player while it does. The waveform
 * shows where it is; a click on it jumps there.
 */
export function TakesBoard({ takes, picks, sets, onPick }: { takes: Take[] | null; picks: Picks; sets: Sets; onPick: (file: string, pick: Pick | null) => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [paused, setPaused] = useState(true);
  const [at, setAt] = useState(0);

  // One audio element for the board, following the take it plays.
  useEffect(() => {
    const el = new Audio();
    el.preload = 'auto';
    audio.current = el;
    const time = () => setAt(el.duration ? el.currentTime / el.duration : 0);
    const pause = () => setPaused(el.paused);
    el.addEventListener('timeupdate', time);
    el.addEventListener('play', pause);
    el.addEventListener('pause', pause);
    el.addEventListener('ended', pause);
    // The player taking over pauses the take.
    const stop = music.subscribe(() => { if (music.on) el.pause(); });
    return () => {
      el.pause();
      el.removeAttribute('src');
      stop();
    };
  }, []);

  const play = (take: Take, from?: number) => {
    const el = audio.current;
    if (!el) return;
    if (music.on) music.click(false);
    if (current !== take.file) {
      el.src = take.url;
      el.volume = Math.min(1, 10 ** ((TARGET_LUFS - (take.lufs ?? TARGET_LUFS)) / 20));
      setCurrent(take.file);
      setAt(from ?? 0);
    }
    if (from !== undefined) el.currentTime = from * (take.duration || el.duration || 0);
    if (el.paused || from !== undefined) void el.play();
    else el.pause();
  };

  if (takes === null) return <p className="type-label-sm ms-muted">Loading takes…</p>;
  if (takes.length === 0) {
    return (
      <div className="ms-empty">
        <p className="type-body-lg">No takes yet.</p>
        <p className="type-label-sm ms-muted">With the ElevenLabs key in the Keychain, this makes one take of each of the twelve ideas, about 37 minutes of music:</p>
        <code className="type-mono-sm">node tools/music-generate.ts --go</code>
        <p className="type-label-sm ms-muted">The ideas and the shared brief are in tools/music-prompts.ts.</p>
      </div>
    );
  }

  return (
    <div className="ms-takes">
      {CHANNELS.map(channel => {
        // Full takes first, then sketches, each in file order.
        const list = takes.filter(take => take.channel === channel).sort((a, b) => Number(Boolean(a.sketch)) - Number(Boolean(b.sketch)) || a.file.localeCompare(b.file));
        const kept = list.filter(take => picks[take.file] === 'keep').length;
        return (
          <section key={channel} className="ms-channel" aria-label={channelName(channel)}>
            <header className="ms-channel-head">
              <h3 className="type-label-md">{channelName(channel)}</h3>
              {list.length > 0 && <span className="type-label-sm ms-muted">{kept} kept of {list.length}</span>}
            </header>
            {list.length === 0 && <p className="type-label-sm ms-muted">No takes for this channel yet.</p>}
            {list.some(take => take.sketch) && <p className="type-label-sm ms-muted">Keep the sketches worth full tracks. Until the channel has full takes, the player plays its sketches.</p>}
            <ul className="ms-take-list">
              {list.map(take => {
                const name = takeName(take);
                const pick = picks[take.file];
                const playing = current === take.file && !paused;
                const place = (sets[channel] ?? []).map(entryFile).indexOf(take.file) + 1;
                return (
                  <li key={take.file} className="ms-take" data-pick={pick}>
                    <button type="button" className="ms-play pressable" aria-label={playing ? `Pause ${name}` : `Play ${name}`} onClick={() => play(take)}>
                      <Icon name={playing ? 'pause' : 'play'} />
                    </button>
                    <div className="ms-take-name" title={take.prompt}>
                      <span className="type-label-md">{name}</span>
                      <span className="type-label-sm ms-muted">{place > 0 && <span className="ms-set">Set {place} · </span>}{clock(take.duration)} · {take.key?.name ?? 'Key unknown'}{take.features ? ` ${take.features.camelot}` : ''}</span>
                    </div>
                    <Waveform peaks={take.peaks} duration={take.duration} progress={current === take.file ? at : 0} label={`Seek in ${name}`} onSeek={x => play(take, x)} />
                    <div className="ms-pick" role="group" aria-label={`Keep or cut ${name}`}>
                      <button type="button" className="segment type-label-sm" aria-pressed={pick === 'keep'} onClick={() => onPick(take.file, pick === 'keep' ? null : 'keep')}>Keep</button>
                      <button type="button" className="segment type-label-sm" aria-pressed={pick === 'cut'} onClick={() => onPick(take.file, pick === 'cut' ? null : 'cut')}>Cut</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** Seconds the arrow keys move along a take, and Page Up and Page Down. */
const STEP = 5;
const PAGE = 30;

/**
 * The take's peaks as thin bars, the played part darker. A slider: a click jumps
 * there (on release, as every click does), and the arrow keys, Page Up and Down,
 * Home and End move through it.
 */
function Waveform({ peaks, duration, progress, label, onSeek }: { peaks: number[]; duration: number; progress: number; label: string; onSeek: (x: number) => void }) {
  const clip = `played-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const width = peaks.length * 2;
  const bars = peaks.map((p, i) => `M${i * 2 + 0.5} ${16 - Math.max(0.5, p * 15)}v${Math.max(1, p * 30)}`).join('');
  const to = (x: number) => onSeek(Math.min(1, Math.max(0, x)));
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    to((e.clientX - box.left) / box.width);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const seconds = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: PAGE, PageDown: -PAGE }[e.key];
    const x = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : seconds !== undefined && duration > 0 ? progress + seconds / duration : null;
    if (x === null) return;
    e.preventDefault();
    to(x);
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      className="ms-wave"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(progress * duration)}
      aria-valuetext={`${clock(progress * duration)} of ${clock(duration)}`}
      onClick={click}
      onKeyDown={key}
    >
      <svg viewBox={`0 0 ${width} 32`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id={clip}>
            <rect x="0" y="0" width={width * progress} height="32" />
          </clipPath>
        </defs>
        <path d={bars} className="ms-wave-rest" />
        <path d={bars} className="ms-wave-played" clipPath={`url(#${clip})`} />
      </svg>
    </div>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

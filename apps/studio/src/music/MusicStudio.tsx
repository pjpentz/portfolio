import { useEffect, useMemo, useRef, useState } from 'react';
import type { Theme } from '@portfolio/demo-engine/react';
import { hero } from '@portfolio/content';
import { DisplayControl, DisplaySettingsProvider, HomeHero, IconButton, music, MusicControl, MusicControlView, useDisplaySettings, useTypeface } from '@portfolio/ui';
import { Segments } from '../Segments.tsx';
import { setParam } from '../url.ts';
import { libraryOf, loadPicks, loadSets, loadTakes, savePick, type Pick, type Picks, type Sets, type Source, type Take } from './library.ts';
import { StudioTransport } from './StudioTransport.tsx';
import { TakesBoard } from './TakesBoard.tsx';
import './music-studio.css';

/**
 * ?view=music: Music as the site ships it (packages/ui MusicControl), in the hero and
 * the rail, playing what the site plays by default: its playlist, one button. The
 * header's transport is Patrick's, to step through tracks and hear the mixes; Plays
 * switches to the curated sets or the takes to audition them; Sweep again replays
 * the headline's light; the states show every moment of the control side by side;
 * the takes below are where he keeps or cuts what ElevenLabs made.
 */
export function MusicStudio({ theme }: { theme: Theme; onTheme: (theme: Theme) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [takes, setTakes] = useState<Take[] | null>(null);
  const [picks, setPicks] = useState<Picks>({});
  const [source, setSource] = useState<Source>(() => {
    const value = new URLSearchParams(location.search).get('source');
    return value === 'set' || value === 'kept' || value === 'all' ? value : 'site';
  });
  const [sets, setSets] = useState<Sets>({});
  const [sweeps, setSweeps] = useState(0);

  useEffect(() => {
    void Promise.all([loadTakes(), loadPicks(), loadSets()]).then(([t, p, s]) => { setTakes(t); setPicks(p); setSets(s); });
  }, []);

  const library = useMemo(() => libraryOf(takes ?? [], picks, source, sets), [takes, picks, source, sets]);
  // A new source while playing restarts the music once its library is in, since a
  // playing session keeps its tracks.
  const restart = useRef(false);
  useEffect(() => {
    music.setLibrary(library);
    if (restart.current && music.on) {
      music.click(false);
      music.click(true);
    }
    restart.current = false;
  }, [library]);

  const chooseSource = (next: Source) => {
    // The site plays only its playlist, as Lo-fi's.
    if (next === 'site') music.setGenre('lofi');
    setSource(next);
    setParam('source', next);
    restart.current = next !== source;
  };
  const pick = async (file: string, value: Pick | null) => setPicks(await savePick(file, value));

  const kept = takes?.filter(take => picks[take.file] === 'keep').length ?? 0;
  const counts = takes ? `${takes.length} take${takes.length === 1 ? '' : 's'}, ${kept} kept` : 'Loading takes';

  return (
    <div className="ms-page" data-theme={theme}>
      <div ref={root} className="ms-root">
        <DisplaySettingsProvider root={root}>
          <header className="ms-bar">
            <a className="type-label-md" href="?">Studio</a>
            <h1 className="type-label-md">Music</h1>
            <span className="type-label-sm ms-muted">{counts}</span>
            <span className="ms-space" />
            <button type="button" className="segment type-label-sm" onClick={() => setSweeps(n => n + 1)}>Sweep again</button>
            <Segments label="Plays" value={source} options={[['site', 'The site'], ['set', 'The set'], ['kept', 'Kept takes'], ['all', 'All takes']]} onChange={chooseSource} />
            <StudioTransport />
          </header>

          <main className="ms-main">
            <section className="ms-hero" aria-label="Live player">
              <HomeHero title={hero.title} subtitle={hero.subtitle} musicSubtitle={hero.musicSubtitle} sweepAgain={sweeps} />
              <p className="type-label-sm ms-muted ms-note">
                {source === 'site'
                  ? 'The site’s controls and the site’s music: its playlist, the two Lo-fi songs then the second Chillstep, in a loop, from content/src/playlist.ts. Music only plays and pauses. It keeps playing in a hidden tab. Pluck the headline while it plays.'
                  : 'Auditioning: the transport’s Channel picks whose takes play, in turn from the first, with skip and Hear the mix. The site still plays its own playlist. Pluck the headline while it plays.'}
              </p>
            </section>

            <section className="ms-section">
              <h2 className="type-heading-2">States</h2>
              <StatesBoard />
            </section>

            <section className="ms-section">
              <h2 className="type-heading-2">Takes</h2>
              <TakesBoard takes={takes} picks={picks} sets={sets} onPick={pick} />
            </section>
          </main>

          <Rail />
        </DisplaySettingsProvider>
      </div>
    </div>
  );
}

/** The rail in the bottom left corner, live and always out. */
function Rail() {
  const settings = useDisplaySettings();
  const typeface = useTypeface();
  return (
    <div className="display-rail" role="group" aria-label="Display settings, rail">
      <IconButton icon="sun" label="Dark theme" tooltip="Theme" tooltipSide="right" aria-pressed={settings.resolvedTheme === 'dark'} onClick={settings.toggleTheme} />
      <IconButton art={<span className="type-mono-sm">Aa</span>} label="Typeface" tooltip="Typeface" tooltipSide="right" aria-describedby={typeface.describedBy} onClick={typeface.onClick} />
      <MusicControl place="rail" />
      {typeface.extras}
    </div>
  );
}

type Frame = { id: string; title: string; note: string; on: boolean; rail?: boolean; hovered?: boolean; loading?: boolean };

const FRAMES: Frame[] = [
  { id: 'rest', title: 'At rest', note: 'Theme, Typeface and Music: three plain buttons. Nothing plays until Music is pressed.', on: false },
  { id: 'rest-hover', title: 'Hovering Music', note: 'The note stays the note; the tooltip says “Play music” with a small play.', on: false, hovered: true },
  { id: 'loading', title: 'Loading the first song', note: 'On a slow connection, from 350 ms after the press until the first sound: an arc in the sun’s colour goes round the outline, and the tooltip says “Loading song”.', on: true, loading: true },
  { id: 'playing', title: 'Playing', note: 'Pause where the note was, on frosted glass over the light (live above).', on: true },
  { id: 'playing-hover', title: 'Hovering pause', note: 'Over the light, the light gathers under it instead of a fill.', on: true, hovered: true },
  { id: 'rail-rest', title: 'Rail, nothing playing', note: 'Theme, Typeface and Music, stacked.', on: false, rail: true },
  { id: 'rail-loading', title: 'Rail, loading', note: 'The same arc round the icon button.', on: true, rail: true, loading: true },
  { id: 'rail-playing', title: 'Rail, playing', note: 'Pause, with an outline while the light is up.', on: true, rail: true },
];

/** Every moment of the control, drawn still from props. */
function StatesBoard() {
  return (
    <div className="ms-states">
      {FRAMES.map(frame => {
        const music = <MusicControlView place={frame.rail ? 'rail' : 'hero'} on={frame.on} lit={frame.on} loading={frame.loading} hovered={frame.hovered} />;
        return (
          <figure key={frame.id} className="ms-frame">
            <div className="ms-stage" data-rail={frame.rail || undefined} data-closed="" inert>
              {frame.rail ? (
                <div className="ms-still-rail">
                  <IconButton icon="sun" label="Dark theme" tooltip={false} />
                  <IconButton art={<span className="type-mono-sm">Aa</span>} label="Typeface" tooltip={false} />
                  {music}
                </div>
              ) : (
                <div className="display-controls">
                  <DisplayControl icon="sun" label="Dark theme" />
                  <DisplayControl text="Aa" label="Typeface" />
                  {music}
                </div>
              )}
            </div>
            <figcaption>
              <span className="type-label-md">{frame.title}</span>
              <span className="type-label-sm ms-muted">{frame.note}</span>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

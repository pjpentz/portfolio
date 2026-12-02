import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { compactLayout, snapshotAt, type ClickCheck, type CursorPath, type Layout, type Size, type Step } from '@portfolio/demo-engine';
import { DemoPlayer, DemoStage, usePlayback, type Theme } from '@portfolio/demo-engine/react';
import '@portfolio/demo-engine/player.css';
import { buildReport, Checks, type Report } from './Checks.tsx';
import { Overlay, type OverlayOptions } from './Overlay.tsx';
import { scenes, type StudioScene } from './scenes.ts';
import { Home, Shell, type Page } from './Shell.tsx';
import { MoonIcon, SunIcon } from '@portfolio/system-viewer';

const SIZES = {
  phone: { label: 'Phone 360 × 270', width: 360, height: 270 },
  small: { label: 'Card 672 × 504', width: 672, height: 504 },
  card: { label: 'Card 896 × 672', width: 896, height: 672 },
  large: { label: 'Large 1344 × 1008', width: 1344, height: 1008 },
} as const;
/** 'fit' is the largest card that fits the window, so resizing it sweeps from phone to large screens. */
type SizeKey = keyof typeof SIZES | 'fit';
const isSizeKey = (value: string | null): value is SizeKey => value === 'fit' || (value !== null && Object.hasOwn(SIZES, value));
const FRAME = 1 / 30;
/** Opening state from the link: ?view=studio|system|player, scene=, t=, size=, theme=. Read once. */
const params = new URLSearchParams(location.search);
/** Instant steps stay highlighted briefly so they can be seen in the table. */
const isActive = (step: Step, t: number) => t >= step.start && t < Math.max(step.end, step.start + 0.15);

const view = params.get('view');
const entry = scenes.find(s => s.scene.id === params.get('scene')) ?? scenes[0];
const page: Page = view === 'themes' ? 'themes' : view === 'studio' || params.has('scene') ? 'studio' : 'home';
const Themes = lazy(() => import('./Themes.tsx').then(module => ({ default: module.Themes })));

export default function StudioView({ theme, onTheme }: { theme: Theme; onTheme: (theme: Theme) => void }) {
  if (view === 'player' && entry) return <PlayerPreview entry={entry} />;
  return (
    <Shell page={page} sceneId={entry?.scene.id} theme={theme}>
      {page === 'studio' && (entry ? <SceneStudio entry={entry} theme={theme} onTheme={onTheme} /> : <p>No scenes registered.</p>)}
      {page === 'home' && <Home />}
      {page === 'themes' && <Suspense fallback={<p role="status">Loading themes…</p>}><Themes onTheme={onTheme} /></Suspense>}
    </Shell>
  );
}

/**
 * Cursor targets are measured once per mount. After a hot update the scene's
 * markup may have changed, so remount the stage to measure it again.
 */
function useHotRevision() {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const hot = import.meta.hot;
    if (!hot) return;
    const bump = () => setRevision(r => r + 1);
    hot.on('vite:afterUpdate', bump);
    return () => hot.off('vite:afterUpdate', bump);
  }, []);
  return revision;
}

function SceneStudio({ entry, theme, onTheme }: { entry: StudioScene; theme: Theme; onTheme: (theme: Theme) => void }) {
  const { scene, reference } = entry;
  const [sizeKey, setSizeKey] = useState(initialSize);
  const [rate, setRate] = useState(1);
  const [compare, setCompare] = useState(Boolean(reference?.video));
  const [overlay, setOverlay] = useState<OverlayOptions>({ targets: false, path: false, reference: false });
  const playback = usePlayback({ duration: scene.script.duration, staticTime: scene.staticTime, autoplay: false, initiallyPaused: true, rate });
  const revision = useHotRevision();
  const { time } = playback;
  const video = useRef<HTMLVideoElement>(null);

  // ?t=12.5&size=phone&theme=dark opens paused at a moment, so a review note can link to it.
  useEffect(() => {
    const t = Number(params.get('t'));
    if (t > 0) playback.seek(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const views = useRef<HTMLElement>(null);
  // Keep room under the card for its caption.
  const size = useCardSize(sizeKey, views, 40);

  // Keep the reference recording on the same clock.
  useEffect(() => {
    const element = video.current;
    if (!element || !reference) return;
    const target = Math.min(time, reference.data.duration - 0.01);
    element.playbackRate = rate;
    if (playback.playing) {
      if (element.paused) element.play().catch(() => undefined);
      if (Math.abs(element.currentTime - target) > 0.08) element.currentTime = target;
    } else {
      if (!element.paused) element.pause();
      element.currentTime = target;
    }
  }, [time, playback.playing, rate, reference]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      if (event.key === ' ') { event.preventDefault(); playback.toggle(); }
      if (event.key === 'ArrowRight') playback.seek(time + (event.shiftKey ? 0.5 : FRAME));
      if (event.key === 'ArrowLeft') playback.seek(time - (event.shiftKey ? 0.5 : FRAME));
      if (event.key === 'Home') playback.seek(0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const [measured, setMeasured] = useState<{ layout: Layout; path: CursorPath } | null>(null);
  const layout = measured?.layout ?? null;
  const [saveNote, setSaveNote] = useState<string | null>(null);
  // Writes scenes/<id>/src/layout.ts through the dev server; the hot update then re-measures and re-checks.
  const saveLayout = async () => {
    if (!measured) return;
    setSaveNote('Saving…');
    try {
      const response = await fetch('/__studio/layout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ scene: scene.id, layout: compactLayout(measured.layout) }),
      });
      const text = await response.text();
      setSaveNote(!response.ok ? `Not saved: ${text}` : scene.layout ? `Saved ${text}` : `Saved ${text}. Import it in the scene's index.ts as \`layout\`.`);
    } catch (error) {
      setSaveNote(`Not saved: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  // Checks depend on card size too (the loop seam uses the camera), so recompute on resize.
  const report: Report | null = useMemo(
    () => (measured ? buildReport(scene, measured.layout, measured.path, { width: size.width, height: size.height }, reference) : null),
    [measured, scene, size.width, size.height, reference],
  );
  const checks: ClickCheck[] = report?.clicks ?? [];
  const stageStyle: CSSProperties = { width: size.width, height: size.height, aspectRatio: 'auto' };
  const active = scene.script.steps.filter(s => isActive(s, time));

  return (
    <div className="studio" data-theme={theme}>
      <header className="studio-bar">
        <h1>{scene.title}</h1>
        <SizeSelect value={sizeKey} onChange={setSizeKey} />
        <span className="studio-toggles">
          <Toggle label="Targets" on={overlay.targets} set={v => setOverlay({ ...overlay, targets: v })} />
          <Toggle label="Path" on={overlay.path} set={v => setOverlay({ ...overlay, path: v })} />
          {reference && <Toggle label="Real clicks" on={overlay.reference} set={v => setOverlay({ ...overlay, reference: v })} />}
          {reference?.video && <Toggle label="Original" on={compare} set={setCompare} />}
        </span>
        <a className="studio-link" href={`?view=player&scene=${scene.id}&theme=${theme}&size=${sizeKey}`}>Visitor player</a>
        <button type="button" className="studio-icon-button" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Theme" onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
        </button>
      </header>

      <main ref={views} className="studio-views">
        <figure>
          <DemoStage
            key={revision}
            scene={scene}
            time={time}
            theme={theme}
            style={stageStyle}
            className="studio-stage"
            measure
            onMeasure={(nextLayout, path) => {
              // For console debugging: window.__studio.path, .layout, .scene
              Object.assign(window, { __studio: { scene, reference, layout: nextLayout, path } });
              setMeasured({ layout: nextLayout, path });
            }}
            overlay={frame => (overlay.targets || overlay.path || overlay.reference) && <Overlay frame={frame} options={overlay} reference={reference} />}
          />
          <figcaption>Coded scene · {size.width} × {size.height}</figcaption>
        </figure>
        {reference?.video && compare && (
          <figure>
            <video ref={video} src={reference.video} muted playsInline preload="auto" style={{ width: Math.min(size.width, 896), aspectRatio: '4 / 3' }} />
            <figcaption>Original recording</figcaption>
          </figure>
        )}
      </main>

      <section className="studio-transport">
        <button type="button" onClick={playback.toggle}>{playback.playing ? 'Pause' : 'Play'}</button>
        <button type="button" onClick={() => playback.seek(time - FRAME)} aria-label="Previous frame">‹</button>
        <button type="button" onClick={() => playback.seek(time + FRAME)} aria-label="Next frame">›</button>
        <select value={rate} onChange={e => setRate(Number(e.target.value))} aria-label="Speed">
          {[0.25, 0.5, 1].map(r => <option key={r} value={r}>{r}×</option>)}
        </select>
        <output>{time.toFixed(3)}s / {scene.script.duration.toFixed(2)}s</output>
        <span className="studio-active">{active.map(s => s.id).join(' · ')}</span>
      </section>
      <Scrubber steps={scene.script.steps} duration={scene.script.duration} time={time} onSeek={playback.seek} referenceClicks={reference?.data.clicks.map(c => c.t)} />
      <Checks report={report} onSeek={playback.seek} onSave={saveLayout} saveNote={saveNote} />
      <Steps steps={scene.script.steps} time={time} onSeek={playback.seek} entry={entry} checks={checks} layout={layout} />
    </div>
  );
}

function PlayerPreview({ entry }: { entry: StudioScene }) {
  const [theme, setTheme] = useState<Theme>(params.get('theme') === 'dark' ? 'dark' : 'light');
  const [sizeKey, setSizeKey] = useState(initialSize);
  const area = useRef<HTMLElement>(null);
  // Keep room under the card for the note.
  const size = useCardSize(sizeKey, area, 56);
  const revision = useHotRevision();
  return (
    <div className="studio studio-player-preview" data-theme={theme}>
      <header className="studio-bar">
        <strong>Visitor player</strong>
        <SizeSelect value={sizeKey} onChange={setSizeKey} />
        <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? 'Dark' : 'Light'}</button>
        <a href={`${location.pathname}?scene=${entry.scene.id}&theme=${theme}&size=${sizeKey}`}>Back to studio</a>
      </header>
      <main ref={area}>
        <DemoPlayer
          key={revision}
          scene={entry.scene}
          theme={theme}
          style={{ width: size.width, borderRadius: 16, overflow: 'hidden' }}
        />
        <p className="studio-note">{size.width} × {size.height}. Scroll this card out of view to check pause and resume. Add ?motion=reduce for the reduced-motion pose.</p>
      </main>
      <div style={{ height: '120vh' }} />
    </div>
  );
}

function initialSize(): SizeKey {
  const value = params.get('size');
  return isSizeKey(value) ? value : 'card';
}

function SizeSelect({ value, onChange }: { value: SizeKey; onChange: (key: SizeKey) => void }) {
  return (
    <select value={value} onChange={e => { if (isSizeKey(e.target.value)) onChange(e.target.value); }} aria-label="Card size">
      {Object.entries(SIZES).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
      <option value="fit">Fit window</option>
    </select>
  );
}

/**
 * The card size for a size key. 'fit' is the largest 4:3 card that fits the
 * width of `area` and the window below its top, less `reserve` for what sits
 * under the card, the way an enlarged view fills a visitor's screen.
 */
function useCardSize(key: SizeKey, area: RefObject<HTMLElement | null>, reserve: number): Size {
  const box = useFitBox(area, reserve);
  if (key !== 'fit') return SIZES[key];
  if (!box.width || !box.height) return SIZES.card;
  const width = Math.round(Math.max(240, Math.min(box.width, (box.height * 4) / 3)));
  return { width, height: Math.round((width * 3) / 4) };
}

function useFitBox(ref: RefObject<HTMLElement | null>, reserve: number): Size {
  const [box, setBox] = useState<Size>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const next = { width: Math.floor(rect.width), height: Math.floor(window.innerHeight - (rect.top + window.scrollY) - reserve) };
      setBox(b => (b.width === next.width && b.height === next.height ? b : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref, reserve]);
  return box;
}

function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return <label><input type="checkbox" checked={on} onChange={e => set(e.target.checked)} />{label}</label>;
}

function Scrubber({ steps, duration, time, onSeek, referenceClicks = [] }: { steps: readonly Step[]; duration: number; time: number; onSeek: (t: number) => void; referenceClicks?: number[] }) {
  const pct = (t: number) => `${(t / duration) * 100}%`;
  return (
    <div className="studio-scrubber">
      <div className="studio-lanes" aria-hidden="true">
        {steps.map(step => (
          <span
            key={step.id}
            className={`studio-mark is-${step.kind}`}
            style={{ left: pct(step.start), width: `max(2px, ${pct(step.end - step.start)})` }}
            title={`${step.id} ${step.start.toFixed(2)}–${step.end.toFixed(2)}s`}
          />
        ))}
        {referenceClicks.map((t, i) => <span key={i} className="studio-mark is-reference" style={{ left: pct(t) }} title={`Original click ${t.toFixed(2)}s`} />)}
        <span className="studio-playhead" style={{ left: pct(time) }} />
      </div>
      <input type="range" min={0} max={duration} step={0.001} value={time} onChange={e => onSeek(Number(e.target.value))} aria-label="Scene time" />
    </div>
  );
}

function Steps({ steps, time, onSeek, entry, checks, layout }: { steps: readonly Step[]; time: number; onSeek: (t: number) => void; entry: StudioScene; checks: ClickCheck[]; layout: Layout | null }) {
  // Where the recorded click fell inside our target, as a move() anchor.
  const originalSpot = (step: Step, refTime: number | null) => {
    if (step.kind !== 'click' || refTime === null || !layout || !entry.reference) return '';
    const click = clicks.find(c => c.t === refTime);
    const box = snapshotAt(layout, step.start).targets[step.target];
    if (!click || !box) return '';
    const p = entry.reference.toWorld(click);
    const x = (p.x - box.rect.x) / box.rect.width;
    const y = (p.y - box.rect.y) / box.rect.height;
    const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    return `${inside ? '' : 'outside '}{ x: ${x.toFixed(2)}, y: ${y.toFixed(2)} }`;
  };
  const clicks = entry.reference?.data.clicks ?? [];
  const keys = entry.reference?.data.keys ?? [];
  // Pair each click and typing step with the nearest event in the recording.
  const referenceTime = (step: Step) => {
    const pool = step.kind === 'click' ? clicks.map(c => c.t) : step.kind === 'type' || step.kind === 'key' ? keys.map(k => k.t) : [];
    const nearest = pool.reduce<number | null>((best, t) => (Math.abs(t - step.start) < 0.5 && (best === null || Math.abs(t - step.start) < Math.abs(best - step.start)) ? t : best), null);
    return nearest;
  };
  return (
    <table className="studio-steps">
      <thead><tr><th>Step</th><th>Kind</th><th>Start</th><th>End</th><th>Original</th><th>Δ</th><th>Click lands</th><th>Original spot</th></tr></thead>
      <tbody>
        {steps.map(step => {
          const ref = referenceTime(step);
          const on = isActive(step, time);
          return (
            <tr key={step.id} className={on ? 'is-active' : undefined} onClick={() => onSeek(Math.max(0, step.start - (step.kind === 'click' ? 0.25 : 0)))}>
              <td>{step.id}</td>
              <td>{step.kind}</td>
              <td>{step.start.toFixed(2)}</td>
              <td>{step.end.toFixed(2)}</td>
              <td>{ref === null ? '' : ref.toFixed(2)}</td>
              <td>{ref === null ? '' : `${step.start - ref >= 0 ? '+' : ''}${(step.start - ref).toFixed(2)}`}</td>
              <td>{(() => {
                const check = checks.find(c => c.id === step.id);
                if (!check) return '';
                if (check.moving) return <span className="studio-bad">cursor still moving</span>;
                return check.lands ? <span className="studio-good">on {check.target}</span> : <span className="studio-bad">misses {check.target}</span>;
              })()}</td>
              <td>{originalSpot(step, ref)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

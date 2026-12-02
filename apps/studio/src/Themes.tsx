import { useEffect, useRef, useState, type ReactNode } from 'react';
import { clamp01 } from '@portfolio/demo-engine';
import type { Theme } from '@portfolio/demo-engine/react';
import { useRadioGroup } from '@portfolio/ui';
import {
  ALL_ENTRIES, AccountMenu, AppShell, COLOR_LABELS, COLORS, DEFAULT_APPEARANCE, ENTER_SECONDS, MoreMenu, NAV_LABELS, NAV_STYLES, PageView, PILL_MOTIONS, railItemOf, railY, SidebarView,
  type Appearance, type ExtraItem, type Mode, type Page, type Pill, type PillMotion, type Pinned, type ThemeColor,
} from '@portfolio/ui-simplepractice-redesign';
import { setParam } from './url.ts';
import './themes.css';

/**
 * Review page for the SimplePractice redesign concept's color system: one large live
 * screen with the appearance controls, then every color × nav style for the
 * chosen mode and screen. ?view=themes&page=&color=&nav=&mode=
 */

const PAGES: { id: Page; label: string }[] = [
  { id: 'calendar', label: 'Calendar' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'clients', label: 'Clients' },
  { id: 'profile', label: 'Client profile' },
];
const SWATCH: Record<ThemeColor, string> = { sun: '#ffc700', lavender: '#6f4df4', red: '#fda5a5', green: '#6ad77f', blue: '#71cdfe' };

function read<T extends string>(key: string, options: readonly T[], fallback: T): T {
  const value = new URLSearchParams(location.search).get(key);
  return options.find(option => option === value) ?? fallback;
}

/** ?view=themes&frame=1 draws only the app at 1:1, for screenshots against Figma. */
const frameOnly = new URLSearchParams(location.search).get('frame') === '1';

/** The menus to review as stills, drawn over the live screen. */
type Overlay = 'none' | 'more' | 'account' | 'appearance';
const OVERLAYS: { value: Overlay; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'more', label: 'More' },
  { value: 'account', label: 'Account menu' },
  { value: 'appearance', label: 'Appearance' },
];

/** Extra state for the large preview only: menus, pinned sections and a screen change in motion. */
type Extras = { overlay: Overlay; pinned: readonly Pinned[]; pill?: Pill; enter?: number; chart?: number };

/** How fast the lab plays its motion: real time, or a quarter speed to study it. */
type Speed = '1' | '0.25';

/** Runs `frame(p)` from 0 to 1 over `seconds` with requestAnimationFrame, then `frame(undefined)`. Returns a cancel. */
function play(seconds: number, frame: (p: number | undefined) => void) {
  const start = performance.now();
  let id = requestAnimationFrame(function tick(now) {
    const p = Math.min(1, (now - start) / (seconds * 1000));
    if (p < 1) { frame(p); id = requestAnimationFrame(tick); }
    else frame(undefined);
  });
  return () => cancelAnimationFrame(id);
}

/** A charting library's load: quick start, long soft finish. */
const chartEase = (p: number) => 1 - Math.pow(1 - p, 3);

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Plays a screen change the way the prototype will: the pill moves between
 * rail items while the arriving sidebar and page rise in. Studio only; scenes
 * derive the same values from their timeline. A new `run` replays the last change.
 */
function useScreenChange(page: Page, pinned: readonly Pinned[], motion: PillMotion, speed: number, run: number) {
  const [state, setState] = useState<{ pill?: Pill; enter?: number; chart?: number }>({});
  const last = useRef(page);
  const previous = useRef<Page>(page);
  useEffect(() => {
    const from = run > 0 && last.current === page ? previous.current : last.current;
    if (last.current !== page) previous.current = last.current;
    last.current = page;
    if (from === page || reducedMotion()) return;
    const a = railY(railItemOf(from), pinned);
    const b = railY(railItemOf(page), pinned);
    const pillSeconds = (motion === 'glide' ? 0.36 : 0.42) + Math.abs(b - a) * 0.0006;
    // On the profile the chart draws through its points once its card is in.
    const chart = page === 'profile' ? { at: 0.25, seconds: 0.9 } : undefined;
    const seconds = Math.max(pillSeconds, ENTER_SECONDS, chart ? chart.at + chart.seconds : 0) / speed;
    return play(seconds, p => {
      if (p === undefined) return setState({});
      const t = p * seconds * speed;
      const pillP = Math.min(1, t / pillSeconds);
      setState({
        pill: a === b ? undefined : PILL_MOTIONS[motion](a, b, pillP),
        enter: Math.min(1, t / ENTER_SECONDS),
        chart: chart && clamp01((t - chart.at) / chart.seconds),
      });
    });
  }, [page, run]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

/** Plays Tasks being pinned: its slot opens, then it fades and grows in. */
function usePinMotion(tasks: boolean, speed: number) {
  const [pinIn, setPinIn] = useState<number | undefined>();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!tasks || reducedMotion()) return;
    return play(0.5 / speed, p => setPinIn(p));
  }, [tasks]); // eslint-disable-line react-hooks/exhaustive-deps
  return tasks ? [{ id: 'tasks' as const, in: pinIn }] : [];
}

/** The page around the preview follows the mode being judged; light UI on dark chrome reads wrong. */
export function Themes({ onTheme }: { onTheme?: (theme: Theme) => void }) {
  const [page, setPage] = useState<Page>(() => read('page', PAGES.map(p => p.id), 'calendar'));
  const [appearance, setAppearance] = useState<Appearance>(() => ({
    color: read('color', COLORS, DEFAULT_APPEARANCE.color),
    nav: read('nav', NAV_STYLES, DEFAULT_APPEARANCE.nav),
    mode: read<Mode>('mode', ['light', 'dark'], DEFAULT_APPEARANCE.mode),
  }));
  const choose = (next: Partial<Appearance>) => {
    setAppearance(current => ({ ...current, ...next }));
    for (const [key, value] of Object.entries(next)) setParam(key, value);
  };
  const choosePage = (next: Page) => { setPage(next); setParam('page', next); };
  const [overlay, setOverlay] = useState<Overlay>(() => read('overlay', OVERLAYS.map(o => o.value), 'none'));
  const [tasks, setTasks] = useState(() => new URLSearchParams(location.search).get('pinned') === 'tasks');
  const [motion, setMotion] = useState<PillMotion>(() => read('pill', ['glide', 'stretch'] as const, 'glide'));
  const [speed, setSpeed] = useState<Speed>('1');
  const [run, setRun] = useState(0);
  const live = <LivePreview page={page} appearance={appearance} overlay={overlay} tasks={tasks} motion={motion} speed={Number(speed)} run={run} />;
  // onTheme is a fresh function each render of App; only the mode should trigger this.
  useEffect(() => { onTheme?.(appearance.mode); }, [appearance.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (frameOnly) return <div className="themes-frame">{live}</div>;
  return (
    <main className="themes">
      <header className="themes-head">
        <h1 className="type-heading-1">SimplePractice redesign concept · Color system</h1>
        <p className="type-lead">Five colors × five nav styles × light and dark, generated from each color's hue, base and accent. Light mode follows the Figma frames; dark mode is new.</p>
      </header>

      <div className="themes-controls">
        <Segmented label="Screen" options={PAGES.map(p => ({ value: p.id, label: p.label }))} value={page} onChange={choosePage} />
        <Segmented label="Mode" options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} value={appearance.mode} onChange={mode => choose({ mode })} />
        <Segmented label="Nav style" options={NAV_STYLES.map(n => ({ value: n, label: NAV_LABELS[n] }))} value={appearance.nav} onChange={nav => choose({ nav })} />
        <Segmented label="Menu" options={OVERLAYS} value={overlay} onChange={next => { setOverlay(next); setParam('overlay', next); }} />
        <Segmented label="Pill" options={[{ value: 'glide', label: 'Glide' }, { value: 'stretch', label: 'Stretch (first pass)' }]} value={motion} onChange={next => { setMotion(next); setParam('pill', next); }} />
        <Segmented label="Speed" options={[{ value: '1', label: 'Real time' }, { value: '0.25', label: 'Quarter' }]} value={speed} onChange={setSpeed} />
        <div className="themes-control">
          <span className="themes-label type-label-sm">Motion</span>
          <span className="themes-segmented type-label-sm"><button type="button" onClick={() => setRun(n => n + 1)}>Replay screen change</button></span>
        </div>
        <Segmented label="Rail" options={[{ value: 'default', label: 'Default' }, { value: 'tasks', label: 'Tasks pinned' }]} value={tasks ? 'tasks' : 'default'} onChange={next => { setTasks(next === 'tasks'); setParam('pinned', next === 'tasks' ? 'tasks' : ''); }} />
        <Swatches value={appearance.color} onChange={color => choose({ color })} />
      </div>

      <div className="themes-main">
        <Fit>{live}</Fit>
      </div>
      <p className="themes-note type-label-sm">Switching screens plays the pill, the sidebar and the page arriving together, as the prototype will. Pinning Tasks plays its slot opening in the rail.</p>

      <h2 className="type-heading-2 themes-subhead">Every combination, {appearance.mode} mode</h2>
      <div className="themes-grid" style={{ gridTemplateColumns: `auto repeat(${NAV_STYLES.length}, minmax(0, 1fr))` }}>
        <span />
        {NAV_STYLES.map(nav => <span key={nav} className="themes-axis type-label-sm">{NAV_LABELS[nav]}</span>)}
        {COLORS.map(color => (
          <Row key={color} label={COLOR_LABELS[color]}>
            {NAV_STYLES.map(nav => {
              const cell = { ...appearance, color, nav };
              const on = color === appearance.color && nav === appearance.nav;
              return (
                <button key={nav} type="button" className={on ? 'themes-cell is-on' : 'themes-cell'} onClick={() => choose({ color, nav })} aria-label={`${COLOR_LABELS[color]}, ${NAV_LABELS[nav]}`} aria-pressed={on}>
                  <Fit><Screen page={page} appearance={cell} /></Fit>
                </button>
              );
            })}
          </Row>
        ))}
      </div>
    </main>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <span className="themes-axis is-row type-label-sm">{label}</span>
      {children}
    </>
  );
}

/**
 * The large preview with its motion. The state that changes every frame while
 * a screen change or a pin plays lives here, so the comparison grid beside it
 * doesn't re-render with it.
 */
function LivePreview({ page, appearance, overlay, tasks, motion, speed, run }: { page: Page; appearance: Appearance; overlay: Overlay; tasks: boolean; motion: PillMotion; speed: number; run: number }) {
  const pinned = usePinMotion(tasks, speed);
  const change = useScreenChange(page, pinned, motion, speed, run);
  return <Screen page={page} appearance={appearance} extras={{ overlay, pinned, ...change }} />;
}

function Screen({ page, appearance, extras }: { page: Page; appearance: Appearance; extras?: Extras }) {
  const overlay = extras?.overlay ?? 'none';
  const pinned = extras?.pinned ?? [];
  return (
    <AppShell
      appearance={appearance}
      page={page}
      pinned={pinned}
      pill={extras?.pill}
      open={overlay === 'more' ? 'more' : overlay === 'none' ? undefined : 'avatar'}
      sidebar={<SidebarView page={page} enter={extras?.enter} />}
      overlay={
        overlay === 'more' ? <MoreMenu bottom={railY('more') + 40} order={ALL_ENTRIES} hidden={['tasks', 'marketing', 'supervision'].filter(id => !pinned.some(p => p.id === id)) as ExtraItem[]} hover="more-tasks" />
        : overlay === 'account' ? <AccountMenu appearance={appearance} hover="account-appearance" />
        : overlay === 'appearance' ? <AccountMenu appearance={appearance} panel={1} />
        : undefined
      }
    >
      <PageView page={page} enter={extras?.enter} props={{ profile: { chartIn: chartEase(extras?.chart ?? 1) } }} />
    </AppShell>
  );
}

/** Scales the 1440 × 900 app to the width of its box. */
function Fit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setScale((entry?.contentRect.width ?? 0) / 1440));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="themes-fit" style={{ height: 900 * scale }}>
      {scale > 0 && <div style={{ width: 1440, height: 900, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>}
    </div>
  );
}

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const radio = useRadioGroup(options.map(option => option.value), value, onChange);
  return (
    <div className="themes-control" role="radiogroup" aria-label={label}>
      <span className="themes-label type-label-sm">{label}</span>
      <span className="themes-segmented type-label-sm">
        {options.map((option, index) => (
          <button key={option.value} type="button" {...radio(index)}>{option.label}</button>
        ))}
      </span>
    </div>
  );
}

function Swatches({ value, onChange }: { value: ThemeColor; onChange: (value: ThemeColor) => void }) {
  const radio = useRadioGroup(COLORS, value, onChange);
  return (
    <div className="themes-control" role="radiogroup" aria-label="Color">
      <span className="themes-label type-label-sm">Color</span>
      <span className="themes-swatches">
        {COLORS.map((color, index) => (
          <button
            key={color}
            type="button"
            aria-label={COLOR_LABELS[color]}
            title={COLOR_LABELS[color]}
            className="themes-swatch"
            style={{ background: SWATCH[color] }}
            {...radio(index)}
          />
        ))}
      </span>
    </div>
  );
}

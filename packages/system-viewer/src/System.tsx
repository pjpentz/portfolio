import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import type { Theme } from '@portfolio/demo-engine/react';
import '@portfolio/tokens/fonts.css';
import '@portfolio/tokens/tokens.css';
import { MenuButton, SectionsButton, ThemeButton, Toolbar, ViewButton, type Option } from './system/Appearance.tsx';
import { breakpoints, collection, figmaUrl, findVariable, formatDate, lastSync, SECTIONS } from './system/data.ts';
import { ExternalIcon } from './system/icons.tsx';
import { InspectorPanel, InspectProvider } from './system/inspect.tsx';
import { ComponentSections } from './system/components.tsx';
import { ColorSection, ElevationSection, LayoutSection, MotionSection, OtherSection, PrimitivesSection, ShapeSection, SpacingSection, TypographySection } from './system/sections.tsx';
import { useMedia } from './system/useMedia.ts';
import { useInspect } from './system/InspectContext.ts';
import { setParam } from './url.ts';
import './system.css';

/**
 * The design system, drawn from @portfolio/tokens, which is generated from
 * Figma. A page of its own: its navigation has no link into the demo studio,
 * so it can be shared. Glance at the visuals, hover a token for its code name,
 * click it for the inspector, or switch to the table view for every value.
 */

function readAppearance() {
  const params = new URLSearchParams(location.search);
  const typeface = collection('Typeface');
  const face = params.get('typeface');
  return {
    face: face && typeface.modeValues.includes(face) ? face : typeface.modeValues[0] ?? '',
    table: params.get('table') === '1',
  };
}

export type SystemProps = {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  /** Where the logo leads. The studio reloads the page; the site goes home. */
  home?: string;
  /** Link the Figma file. Off on the site until the file is shared for viewing. */
  figma?: boolean;
  /** Mark what the last Figma sync changed, for checking a sync in the studio. Off on the site. */
  changes?: boolean;
};

export function System({ theme, onTheme, home, figma = true, changes = true }: SystemProps) {
  const typeface = collection('Typeface');
  const [{ face, table }, setAppearance] = useState(readAppearance);
  useEffect(() => {
    const restore = () => setAppearance(readAppearance());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  const device = useDevice();
  const section = useCurrentSection();
  const sections = useSectionsMenu();
  useScrollToHash();

  const chooseTypeface = (face: string) => { setAppearance(previous => ({ ...previous, face })); setParam('typeface', face); };
  const chooseTable = (table: boolean) => { setAppearance(previous => ({ ...previous, table })); setParam('table', table ? '1' : null); };

  const display = findVariable('font/display/family')?.variable;
  const typefaceOptions: Option[] = typeface.modes.map((mode, i) => ({ value: typeface.modeValues[i] ?? mode, label: mode, style: { fontFamily: display?.cssValues[i] } }));
  const groups = [...new Set(SECTIONS.map(s => s.group))];

  return (
    <InspectProvider view={{ theme, typeface: face, device }} changes={changes}>
      <div className="system" data-theme={theme} data-typeface={face}>
        <nav className="ds-nav type-label-sm" aria-label="Design system" onKeyDown={sections.onKeyDown} onBlur={sections.onBlur}>
          <div className="ds-nav-head">
            <a className="ds-nav-brand type-logo" href={home ?? location.pathname} aria-label={home ? 'Patrick Pentz, home' : undefined}>pj.<span>pentz</span></a>
            <Toolbar>
              <ThemeButton theme={theme} onTheme={onTheme} />
              <MenuButton label="Typeface" icon={<span className="ds-aa type-label-md">Aa</span>} value={face} options={typefaceOptions} onChange={chooseTypeface} />
              <ViewButton table={table} onChange={chooseTable} />
            </Toolbar>
            {/* Last in the bar, so its menu follows it in tab order. */}
            <SectionsButton ref={sections.button} open={sections.open} onToggle={sections.toggle} />
          </div>
          <div ref={sections.panel} id="ds-nav-sections" className="ds-nav-sections" data-open={sections.open || undefined}>
            {groups.map(group => (
              <div key={group} className="ds-nav-group">
                <p>{group}</p>
                <ul>
                  {SECTIONS.filter(s => s.group === group).map(s => (
                    <li key={s.id}><a href={`#${s.id}`} aria-current={section === s.id ? 'location' : undefined} onClick={sections.close}>{s.title}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {figma && figmaUrl && (
            <a className="ds-nav-figma" href={figmaUrl} target="_blank" rel="noreferrer">
              Open Figma file
              <ExternalIcon />
            </a>
          )}
        </nav>

        <div className="ds-page">
          <main id="content" tabIndex={-1} className="ds-main">
            <header className="ds-intro">
              <h1 className="type-heading-1">Design system</h1>
              <p className="ds-lead type-lead">The tokens and components behind this site, synced from Figma into code.</p>
              <Sync />
            </header>
            <ColorSection table={table} />
            <TypographySection table={table} onTypeface={chooseTypeface} />
            <SpacingSection table={table} />
            <LayoutSection table={table} />
            <ShapeSection table={table} />
            <ElevationSection table={table} />
            <MotionSection table={table} />
            <ComponentSections />
            <PrimitivesSection table={table} />
            <OtherSection />
          </main>
        </div>

        <InspectorPanel figmaLinks={figma} />
      </div>
    </InspectProvider>
  );
}

/** When Figma last synced. In the studio it also names what changed, and each change opens in the inspector. */
function Sync() {
  const { inspect, changes: marked } = useInspect();
  if (!lastSync) return null;
  const changes = marked ? lastSync.changes : [];
  const shown = changes.slice(0, 3);
  return (
    <p className="ds-sync type-label-sm">
      Last synced {formatDate(lastSync.date)}{changes.length > 0 && ':'}
      {shown.map(c => (c.change === 'removed'
        ? <span key={c.name}>{c.name} removed</span>
        : <button key={`${c.kind}:${c.name}`} type="button" className="ds-alias" title={c.detail} onClick={e => inspect({ kind: c.kind, name: c.name }, e.currentTarget)}>{c.name}</button>))}
      {changes.length > shown.length && <span>+{changes.length - shown.length} more</span>}
    </p>
  );
}

/**
 * On phones the section links fold into a menu under the Sections button, a
 * disclosure: the button opens and closes it, and a pick, Escape, a tap elsewhere
 * or focus moving on closes it, the Typeface menu included. Wider windows show
 * the links in the sidebar and hide the button.
 */
function useSectionsMenu() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const inside = (node: EventTarget | null) => node instanceof Node && Boolean(button.current?.contains(node) || panel.current?.contains(node));
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => { if (!inside(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  return {
    open,
    button,
    panel,
    toggle: () => setOpen(o => !o),
    close: () => setOpen(false),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !open || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
      button.current?.focus();
    },
    onBlur: (event: FocusEvent) => {
      if (open && !inside(event.relatedTarget)) setOpen(false);
    },
  };
}

/** Which Layout mode the window is in, at the breakpoints the site uses. */
function useDevice() {
  const tablet = useMedia(`(min-width: ${breakpoints.tablet}px)`);
  const desktop = useMedia(`(min-width: ${breakpoints.desktop}px)`);
  return desktop ? 'desktop' : tablet ? 'tablet' : 'mobile';
}

/** The section nearest the top of the window, for the navigation. At the very bottom, the last one. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const update = () => {
      let next: string | null = null;
      for (const { id } of SECTIONS) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top < 120) next = id;
      }
      const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent(atBottom ? SECTIONS[SECTIONS.length - 1]?.id ?? next : next);
    };
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    };
    // Tables and font loading can move section boundaries without scrolling.
    const observer = new ResizeObserver(schedule);
    const main = document.querySelector('.ds-main');
    if (main) observer.observe(main);
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  return current;
}

/** Content renders after the browser's own jump to #section, so jump again once it exists. */
function useScrollToHash() {
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import { useMediaQuery } from '../behaviors/useMediaQuery.ts';
import {
  applyChoices, applySettings, DEFAULT_SETTINGS, PERSIST_DISPLAY_SETTINGS, readInheritedSettings, readSettings, saveSettings, TYPEFACES,
  type DisplaySettings, type Theme, type Typeface,
} from './displaySettings.ts';

export type DisplaySettingsValue = DisplaySettings & {
  /** The theme on screen: the visitor's choice, or the system's. */
  resolvedTheme: Theme;
  /** Light ↔ dark. The first press leaves the system default for the opposite of what's showing. */
  toggleTheme: () => void;
  /** Functional → Technical → Editorial → Functional. */
  cycleTypeface: () => void;
  /** A theme by name, or null to follow the system, as the site menu's choices set it. */
  setTheme: (theme: Theme | null) => void;
  setTypeface: (typeface: Typeface) => void;
};

const DisplaySettingsContext = createContext<DisplaySettingsValue | null>(null);

/**
 * Owns the display settings and writes them as data-* attributes on `root`
 * (the <html> element by default). The studio passes its own root so a preview
 * doesn't restyle the studio around it. A nested root follows the settings it
 * inherits, live, and writes only the choices made inside it, so the
 * controls always describe what the preview shows.
 */
export function DisplaySettingsProvider({ children, root, persist = PERSIST_DISPLAY_SETTINGS }: {
  children: ReactNode;
  root?: RefObject<HTMLElement | null>;
  persist?: boolean;
}) {
  const [inherited, setInherited] = useState<DisplaySettings>(DEFAULT_SETTINGS);
  const [choices, setChoices] = useState<Partial<DisplaySettings>>({});
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const nested = root !== undefined;
  const element = useCallback(() => root?.current ?? document.documentElement, [root]);

  // Prerendered HTML always has the defaults. After hydration, adopt whatever
  // the head script restored, so the controls describe what's on screen.
  useEffect(() => {
    if (!nested) {
      setInherited(readSettings(element()));
      return;
    }
    const parent = element().parentElement;
    if (!parent) return;
    const read = () => setInherited(readInheritedSettings(parent));
    read();
    const observer = new MutationObserver(read);
    for (let node: HTMLElement | null = parent; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['data-theme', 'data-typeface'] });
    }
    return () => observer.disconnect();
  }, [element, nested]);

  const settings = useMemo<DisplaySettings>(() => ({ ...inherited, ...choices }), [inherited, choices]);
  const resolvedTheme: Theme = settings.theme ?? (systemDark ? 'dark' : 'light');

  const choose = useCallback((choice: Partial<DisplaySettings>) => {
    const next = { ...choices, ...choice };
    if (nested) applyChoices(element(), next);
    else {
      applySettings(element(), { ...settings, ...choice });
      if (persist) saveSettings({ ...settings, ...choice });
    }
    setChoices(next);
  }, [choices, settings, element, nested, persist]);
  const value = useMemo<DisplaySettingsValue>(() => ({
    ...settings,
    resolvedTheme,
    toggleTheme: () => choose({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' }),
    cycleTypeface: () => choose({ typeface: TYPEFACES[(TYPEFACES.indexOf(settings.typeface) + 1) % TYPEFACES.length] ?? 'functional' }),
    setTheme: theme => choose({ theme }),
    setTypeface: typeface => choose({ typeface }),
  }), [settings, resolvedTheme, choose]);

  return <DisplaySettingsContext.Provider value={value}>{children}</DisplaySettingsContext.Provider>;
}

/** The settings, or null outside a provider: for components that also work without one. */
export function useOptionalDisplaySettings(): DisplaySettingsValue | null {
  return useContext(DisplaySettingsContext);
}

export function useDisplaySettings(): DisplaySettingsValue {
  const value = useContext(DisplaySettingsContext);
  if (!value) throw new Error('useDisplaySettings() needs a DisplaySettingsProvider above it');
  return value;
}

// Display settings: the visitor's theme and typeface choices. Each one is a
// data-* attribute on the root element, which tokens.css reads. Plain
// TypeScript so the head script and tests can use it without React.
//
// Music, the third display control, isn't a setting: it always starts off.

export const THEMES = ['light', 'dark'] as const;
export const TYPEFACES = ['functional', 'technical', 'editorial'] as const;
export type Theme = (typeof THEMES)[number];
export type Typeface = (typeof TYPEFACES)[number];
/** Each typeface's name, as a visitor reads and hears it. */
export const TYPEFACE_NAMES: Record<Typeface, string> = { functional: 'Functional', technical: 'Technical', editorial: 'Editorial' };

export type DisplaySettings = {
  /** null follows the system's light or dark preference. */
  theme: Theme | null;
  typeface: Typeface;
};

export const DEFAULT_SETTINGS: DisplaySettings = { theme: null, typeface: 'functional' };

/**
 * Whether choices survive a reload. Off: every visit starts from the system
 * theme and Functional. Set this to true and nothing else needs
 * to change: the head script restores the saved choices before first paint and
 * the provider saves each change.
 */
export const PERSIST_DISPLAY_SETTINGS = false;
export const STORAGE_KEY = 'portfolio-display';

/** Settings from anything stored or found in the DOM. Unknown values fall back to the defaults; unknown keys are dropped. */
export function parseSettings(value: unknown): DisplaySettings {
  const input = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  return {
    theme: THEMES.find(t => t === input.theme) ?? null,
    typeface: TYPEFACES.find(t => t === input.typeface) ?? DEFAULT_SETTINGS.typeface,
  };
}

/** The data-* attributes for a set of settings. Defaults are left off so the CSS defaults and media queries apply. */
export function settingsAttributes(settings: DisplaySettings): Record<'data-theme' | 'data-typeface', string | null> {
  return {
    'data-theme': settings.theme,
    'data-typeface': settings.typeface === DEFAULT_SETTINGS.typeface ? null : settings.typeface,
  };
}

export function readSettings(element: HTMLElement): DisplaySettings {
  return parseSettings({ theme: element.dataset.theme, typeface: element.dataset.typeface });
}

/** What an element shows: the nearest ancestor's attributes, itself included. */
export function readInheritedSettings(element: HTMLElement): DisplaySettings {
  const inherited = (name: string) => element.closest(`[${name}]`)?.getAttribute(name) ?? undefined;
  return parseSettings({ theme: inherited('data-theme'), typeface: inherited('data-typeface') });
}

/** Writes the settings on the root element. Defaults are removed so the CSS defaults apply. */
export function applySettings(element: HTMLElement, settings: DisplaySettings) {
  setAttributes(element, settingsAttributes(settings));
}

/**
 * Writes a nested root's own choices, defaults included, so they win over the
 * page around it. Anything not chosen is removed and keeps inheriting.
 */
export function applyChoices(element: HTMLElement, choices: Partial<DisplaySettings>) {
  setAttributes(element, { 'data-theme': choices.theme ?? null, 'data-typeface': choices.typeface ?? null });
}

function setAttributes(element: HTMLElement, attributes: Record<string, string | null>) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }
}

/**
 * The inline <head> script that restores saved choices before first paint, so
 * the wrong theme never flashes. null while persistence is off: with nothing
 * saved, the CSS defaults already render the first paint correctly.
 */
export function displaySettingsScript(persist = PERSIST_DISPLAY_SETTINGS): string | null {
  if (!persist) return null;
  const key = JSON.stringify(STORAGE_KEY);
  return [
    'try{',
    `var s=JSON.parse(localStorage.getItem(${key})||"{}"),d=document.documentElement;`,
    `if(${JSON.stringify(THEMES)}.indexOf(s.theme)>-1)d.setAttribute("data-theme",s.theme);`,
    `if(${JSON.stringify(TYPEFACES.slice(1))}.indexOf(s.typeface)>-1)d.setAttribute("data-typeface",s.typeface)`,
    '}catch(e){}',
  ].join('');
}

export function saveSettings(settings: DisplaySettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private windows and blocked storage: the choice still applies to this visit.
  }
}

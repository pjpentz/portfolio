import { useSyncExternalStore } from 'react';

/**
 * Design options Patrick weighs in place, on the real pages (the studio's
 * ?view=options). Dev server only: a link such as
 * /?options=contact-b,theme-dark,touch picks them for as long as the page stays
 * open, page changes included, and the studio's frame changes them live with a
 * message. `touch` draws the page as a phone or tablet would, with no hover and a
 * coarse pointer, since a frame on a laptop can't turn hover off. The page scrolls
 * without a bar, as on a phone or a Mac. The build ignores all of it, so visitors
 * always get the site's own.
 */

let current: Record<string, string> = {};
const listeners = new Set<() => void>();

/** "contact-b,menu-a" over `base`: each question and its choice. */
function parse(text: string | null, base: Record<string, string>): Record<string, string> {
  const next = { ...base };
  for (const part of (text ?? '').split(',')) {
    const at = part.indexOf('-');
    if (at > 0) next[part.slice(0, at)] = part.slice(at + 1);
  }
  return next;
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  const text = new URLSearchParams(location.search).get('options');
  current = parse(text, {});
  // The theme to open in, before the display settings read it.
  const theme = current.theme;
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  if (text !== null) document.documentElement.style.setProperty('scrollbar-width', 'none');
  if (/(?:^|,)touch(?:,|$)/.test(text ?? '')) emulateTouch();
  // In the studio's frame, an Escape the page didn't use goes up to the studio, so
  // Full view can close with the focus inside the site. The check waits until the
  // key's dispatch is over, so a menu's own Escape, added later, comes first.
  if (text !== null && window.parent !== window) {
    window.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      setTimeout(() => {
        if (!event.defaultPrevented) window.parent.postMessage({ type: 'portfolio-escape' }, '*');
      });
    });
  }
  window.addEventListener('message', (event: MessageEvent<unknown>) => {
    const data = event.data;
    if (!isLocal(event.origin) || typeof data !== 'object' || data === null || !('type' in data) || data.type !== 'portfolio-options' || !('options' in data) || typeof data.options !== 'string') return;
    current = parse(data.options, current);
    listeners.forEach(listener => listener());
  });
}

/**
 * Answers hover and pointer queries as a touch screen does: the style sheets' rules
 * and matchMedia alike, swapping hover with none and fine with coarse. Sheets are
 * swapped once each, as they arrive (style changes come in as new sheets).
 */
function emulateTouch() {
  const swap = (query: string) => query.replace(/\(\s*(hover|pointer)\s*:\s*(hover|none|fine|coarse)\s*\)/g, (_, feature: string, value: string) => {
    const other: Record<string, string> = { hover: 'none', none: 'hover', fine: 'coarse', coarse: 'fine' };
    return `(${feature}: ${other[value] ?? value})`;
  });
  const match = window.matchMedia.bind(window);
  window.matchMedia = query => match(swap(query));
  const done = new WeakSet<CSSStyleSheet>();
  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSMediaRule) rule.media.mediaText = swap(rule.media.mediaText);
      if (rule instanceof CSSGroupingRule) visit(rule.cssRules);
    }
  };
  const sweep = () => {
    for (const sheet of Array.from(document.styleSheets)) {
      if (done.has(sheet)) continue;
      done.add(sheet);
      try {
        visit(sheet.cssRules);
      } catch {
        // A sheet from another origin can't be read; the site has none.
      }
    }
  };
  sweep();
  new MutationObserver(sweep).observe(document.head, { childList: true, subtree: true, characterData: true });
}

function isLocal(origin: string) {
  try {
    return ['localhost', '127.0.0.1'].includes(new URL(origin).hostname);
  } catch {
    return false;
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/**
 * One question's choice: the link's, if it's one of `choices`, or the site's own.
 * Always the site's own while prerendering and in the build.
 */
export function useSiteOption<T extends string>(question: string, choices: readonly T[], site: T): T {
  const value = useSyncExternalStore(subscribe, () => current[question], () => undefined);
  return choices.find(choice => choice === value) ?? site;
}

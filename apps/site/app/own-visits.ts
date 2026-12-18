import { useEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * Keeps the owner's own visits out of Vercel's page views and load times, so
 * checking the live site doesn't count as a visitor.
 *
 * Opening any page with `?me` marks this browser as the owner's, and every
 * visit from it is dropped before it's sent. `?me=off` clears the mark. The
 * mark lives in this browser's storage, so each browser and device needs it once.
 */
const PARAM = 'me';
const STORE = 'portfolio:own-visits';

// The last address whose ?me was applied. Each address applies it once, when
// the page opens, so a report sent late from an older page (load times arrive
// when a page is left) reads the latest choice instead of repeating its own.
let applied = '';
// The latest choice, kept here for this tab when storage couldn't save it.
let unsaved: boolean | null = null;

function setMark(on: boolean): void {
  try {
    if (on) localStorage.setItem(STORE, '1');
    else localStorage.removeItem(STORE);
    unsaved = null;
  } catch { unsaved = on; }
}

function hasMark(): boolean {
  if (unsaved !== null) return unsaved;
  try { return localStorage.getItem(STORE) === '1'; } catch { return false; }
}

/** Applies the current address's ?me or ?me=off, once per address. */
function applyAddress(): void {
  const { href, search } = window.location;
  if (href === applied) return;
  applied = href;
  const param = new URLSearchParams(search).get(PARAM);
  if (param !== null) setMark(param !== 'off');
}

// As soon as the site's code runs, so a click away before Vercel's scripts
// load doesn't lose it.
if (typeof window !== 'undefined') applyAddress();

/** Applies ?me on every page change, whether or not a report goes out. */
export function OwnVisitMark(): null {
  const location = useLocation();
  useEffect(applyAddress, [location.key]);
  return null;
}

/** For Analytics' and SpeedInsights' `beforeSend`: null drops the event. */
export function dropOwnVisits<Report>(report: Report): Report | null {
  // A report can come before the page change's effect runs.
  applyAddress();
  return hasMark() ? null : report;
}

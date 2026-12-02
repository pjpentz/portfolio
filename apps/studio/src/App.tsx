import { lazy, Suspense, useEffect, useState } from 'react';
import type { Theme } from '@portfolio/demo-engine/react';
import '@portfolio/tokens/fonts.css';
import '@portfolio/tokens/tokens.css';
import { ArchiveStudio, OptionsStudio } from './private-views.ts';
import { setParam } from './url.ts';

const System = lazy(() => import('@portfolio/system-viewer').then(module => ({ default: module.System })));
const StudioView = lazy(() => import('./Studio.tsx'));
const MusicStudio = lazy(() => import('./music/MusicStudio.tsx').then(module => ({ default: module.MusicStudio })));
const StillView = lazy(() => import('./still/StillView.tsx').then(module => ({ default: module.StillView })));
const PagePreview = lazy(() => import('./page/PagePreview.tsx').then(module => ({ default: module.PagePreview })));
const params = new URLSearchParams(location.search);
const isSystem = params.get('view') === 'system';
const isMusic = params.get('view') === 'music';
const isArchive = params.get('view') === 'archive' && ArchiveStudio !== null;
const isOptions = params.get('view') === 'options' && OptionsStudio !== null;
const isStill = params.get('view') === 'still';
const isPage = params.get('view') === 'page';

export function App() {
  const [theme, setThemeState] = useState(initialTheme);
  const setTheme = (next: Theme) => { setThemeState(next); setParam('theme', next); };
  useEffect(() => {
    document.title = isSystem ? 'Design system · pj.pentz' : isMusic ? 'Music · Studio' : isArchive ? 'Archive · Studio' : isOptions ? 'Options · Studio' : 'Demo Studio';
    const restore = () => setThemeState(initialTheme());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  return (
    <Suspense fallback={<p role="status">Loading {isSystem ? 'design system' : 'studio'}…</p>}>
      {isPage ? <PagePreview theme={theme} /> : isStill ? <StillView theme={theme} /> : isSystem ? <System theme={theme} onTheme={setTheme} /> : isMusic ? <MusicStudio theme={theme} onTheme={setTheme} /> : isArchive && ArchiveStudio ? <ArchiveStudio theme={theme} /> : isOptions && OptionsStudio ? <OptionsStudio theme={theme} onTheme={setTheme} /> : <StudioView theme={theme} onTheme={setTheme} />}
    </Suspense>
  );
}

function initialTheme(): Theme {
  const value = new URLSearchParams(location.search).get('theme');
  return value === 'dark' || value === 'light' ? value : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

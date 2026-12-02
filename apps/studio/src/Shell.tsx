import type { ReactNode } from 'react';
import type { Theme } from '@portfolio/demo-engine/react';
import { tokens } from '@portfolio/tokens';
import '@portfolio/tokens/fonts.css';
import '@portfolio/tokens/tokens.css';
import { ArchiveStudio, OptionsStudio } from './private-views.ts';
import { scenes } from './scenes.ts';
import { SECTIONS } from '@portfolio/system-viewer';
import './shell.css';

export type Page = 'home' | 'studio' | 'system' | 'themes';

const figmaUrl = tokens.figmaFile ? `https://www.figma.com/design/${tokens.figmaFile}` : null;
const current = (on: boolean) => (on ? 'page' : undefined);

/** The app frame: left navigation for the demo studio and the design system, and the page beside it. */
export function Shell({ page, sceneId, theme, children }: { page: Page; sceneId?: string; theme: Theme; children: ReactNode }) {
  return (
    <div className="shell" data-theme={theme}>
      <nav className="shell-nav type-label-sm" aria-label="Studio">
        <a className="shell-brand type-logo" href={location.pathname} aria-current={current(page === 'home')}>
          pj.<span>pentz</span>
        </a>
        <div className="shell-group">
          <a className="shell-group-title" href="?view=studio" aria-current={current(page === 'studio')}>Demo studio</a>
          <ul>
            {scenes.map(({ scene }) => (
              <li key={scene.id}>
                <a href={`?scene=${scene.id}`} aria-current={current(page === 'studio' && scene.id === sceneId)}>{scene.title}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="shell-group">
          <a className="shell-group-title" href="?view=themes" aria-current={current(page === 'themes')}>Product themes</a>
          <ul>
            <li><a href="?view=themes" aria-current={current(page === 'themes')}>SimplePractice redesign concept</a></li>
          </ul>
        </div>
        <div className="shell-group">
          <a className="shell-group-title" href="?view=system" aria-current={current(page === 'system')}>Design system</a>
          <ul>
            {SECTIONS.map(({ id, title }) => (
              <li key={id}>
                <a href={`?view=system#${id}`}>{title}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="shell-group">
          {OptionsStudio && <a className="shell-group-title" href="?view=options">Options</a>}
          <a className="shell-group-title" href="?view=music">Music</a>
          {ArchiveStudio && <a className="shell-group-title" href="?view=archive">Archive</a>}
        </div>
        <div className="shell-foot">
          {figmaUrl && <a href={figmaUrl}>Figma file</a>}
        </div>
      </nav>
      <div className="shell-page">{children}</div>
    </div>
  );
}

const variableCount = tokens.collections.reduce((n, c) => n + c.variables.length, 0);

export function Home() {
  return (
    <main className="home">
      <header>
        <h1 className="type-heading-1">Studio</h1>
        <p className="type-lead">The tools behind the portfolio. They aren't part of the site.</p>
      </header>
      <ul className="home-cards">
        <li>
          <a href="?view=studio">
            <span className="type-body-xl">Demo studio</span>
            <span className="type-body-lg">Scrub, time and check the coded product demos frame by frame.</span>
            <span className="type-mono-sm">{scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'}</span>
          </a>
        </li>
        <li>
          <a href="?view=system">
            <span className="type-body-xl">Design system</span>
            <span className="type-body-lg">Color, type, layout and effects, generated from Figma.</span>
            <span className="type-mono-sm">{variableCount} variables · {tokens.textStyles.length} text styles · {tokens.effectStyles.length} effects</span>
          </a>
        </li>
        {OptionsStudio && (
          <li>
            <a href="?view=options">
              <span className="type-body-xl">Options</span>
              <span className="type-body-lg">Design questions on the real site, at a laptop’s, a tablet’s and two phones’ widths, before one goes on it.</span>
              <span className="type-mono-sm">Runs with pnpm site</span>
            </a>
          </li>
        )}
        {ArchiveStudio && (
          <li>
            <a href="?view=archive">
              <span className="type-body-xl">Archive</span>
              <span className="type-body-lg">Experiments set aside, each with a still and the way back to it.</span>
              <span className="type-mono-sm">Kept on this machine only</span>
            </a>
          </li>
        )}
      </ul>
      <dl className="home-help">
        <div><dt className="type-label-sm">Open this app</dt><dd className="type-mono-sm">pnpm studio</dd></div>
        <div><dt className="type-label-sm">Pull Figma changes</dt><dd className="type-mono-sm">/sync-tokens in Claude</dd></div>
        <div><dt className="type-label-sm">Guide</dt><dd className="type-mono-sm">docs/studio-and-design-system.md</dd></div>
      </dl>
    </main>
  );
}

import type { DemoId } from '@portfolio/content';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import type { HeroLift, SceneLoad } from '@portfolio/ui';
import { prefetchScene } from './scene-files.ts';

/**
 * Each demo id in content/ mapped to its scene package. Dynamic imports keep a
 * scene's code in its own chunk, loaded when the demo nears the viewport, once
 * its files are in the cache (prefetchScene). The prerender loads them all to
 * draw the stills (still-markup/render.tsx).
 */
export const sceneLoaders: Record<DemoId, () => Promise<SceneDefinition>> = {
  'saywave-hero': () => import('@portfolio/scene-saywave-hero').then(module => module.saywaveHero),
  'mbc-hero': () => import('@portfolio/scene-mbc-hero').then(module => module.mbcHero),
  'gummygrab-hero': () => import('@portfolio/scene-gummygrab-hero').then(module => module.gummygrabHero),
  'gummygrab-capture': () => import('@portfolio/scene-gummygrab-capture').then(module => module.gummygrabCapture),
  'gummygrab-board': () => import('@portfolio/scene-gummygrab-board').then(module => module.gummygrabBoard),
  'gummygrab-split': () => import('@portfolio/scene-gummygrab-split').then(module => module.gummygrabSplit),
  'mbc-scheduling': () => import('@portfolio/scene-mbc-scheduling').then(module => module.mbcScheduling),
  'mbc-scoring': () => import('@portfolio/scene-mbc-scoring').then(module => module.mbcScoring),
  'mbc-progress': () => import('@portfolio/scene-mbc-progress').then(module => module.mbcProgress),
  'mbc-system': () => import('@portfolio/scene-mbc-system').then(module => module.mbcSystem),
  'saywave-transform': () => import('@portfolio/scene-saywave-transform').then(module => module.saywaveTransform),
  'saywave-review': () => import('@portfolio/scene-saywave-review').then(module => module.saywaveReview),
  'saywave-visualizers': () => import('@portfolio/scene-saywave-visualizers').then(module => module.saywaveVisualizers),
  'saywave-onboarding': () => import('@portfolio/scene-saywave-onboarding').then(module => module.saywaveOnboarding),
  'spr-hero': () => import('@portfolio/scene-spr-hero').then(module => module.sprHero),
  'spr-branding': () => import('@portfolio/scene-spr-branding').then(module => module.sprBranding),
  'spr-navigation': () => import('@portfolio/scene-spr-navigation').then(module => module.sprNavigation),
  'spr-theming': () => import('@portfolio/scene-spr-theming').then(module => module.sprTheming),
  'offsite-sim-hero': () => import('@portfolio/scene-offsite-sim-hero').then(module => module.offsiteSimHero),
  'offsite-reports': () => import('@portfolio/scene-offsite-reports').then(module => module.offsiteReports),
  'offsite-build': () => import('@portfolio/scene-offsite-build').then(module => module.offsiteBuild),
  'offsite-board': () => import('@portfolio/scene-offsite-board').then(module => module.offsiteBoard),
  'offsite-team': () => import('@portfolio/scene-offsite-team').then(module => module.offsiteTeam),
  'offsite-guide': () => import('@portfolio/scene-offsite-guide').then(module => module.offsiteGuide),
  'offsite-eggs': () => import('@portfolio/scene-offsite-eggs').then(module => module.offsiteEggs),
  'maxdiff-survey': () => import('@portfolio/scene-maxdiff-survey').then(module => module.maxdiffSurvey),
  'maxdiff-export': () => import('@portfolio/scene-maxdiff-export').then(module => module.maxdiffExport),
  'maxdiff-answers': () => import('@portfolio/scene-maxdiff-answers').then(module => module.maxdiffAnswers),
  'maxdiff-results': () => import('@portfolio/scene-maxdiff-results').then(module => module.maxdiffResults),
  'chart-builder': () => import('@portfolio/scene-chart-builder').then(module => module.chartBuilder),
  'chart-builder-columns': () => import('@portfolio/scene-chart-builder-columns').then(module => module.chartBuilderColumns),
  'chart-builder-charts': () => import('@portfolio/scene-chart-builder-charts').then(module => module.chartBuilderCharts),
};

export const demos = Object.fromEntries(
  Object.entries(sceneLoaders).map(([id, load]): [string, SceneLoad] => [id, priority => prefetchScene(id, priority).then(load)]),
) as Record<DemoId, SceneLoad>;

/**
 * How far a hero lifts on its home card's hover. Only the Saywave pill, small on
 * its card, takes the full lift; the rest fill more of the card and take a subtle one.
 */
export const heroLifts: Partial<Record<DemoId, HeroLift>> = { 'saywave-hero': 'full' };

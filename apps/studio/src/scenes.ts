import type { Point } from '@portfolio/demo-engine';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { gummygrabCapture } from '@portfolio/scene-gummygrab-capture';
import { reference as gummygrabReference } from '@portfolio/scene-gummygrab-capture/reference';
import { gummygrabBoard } from '@portfolio/scene-gummygrab-board';
import { reference as boardReference } from '@portfolio/scene-gummygrab-board/reference';
import { gummygrabSplit } from '@portfolio/scene-gummygrab-split';
import { reference as splitReference } from '@portfolio/scene-gummygrab-split/reference';
import { gummygrabHero } from '@portfolio/scene-gummygrab-hero';
import { mbcScheduling } from '@portfolio/scene-mbc-scheduling';
import { reference as schedulingReference } from '@portfolio/scene-mbc-scheduling/reference';
import { mbcProgress } from '@portfolio/scene-mbc-progress';
import { reference as progressReference } from '@portfolio/scene-mbc-progress/reference';
import { mbcScoring } from '@portfolio/scene-mbc-scoring';
import { reference as scoringReference } from '@portfolio/scene-mbc-scoring/reference';
import { mbcSystem } from '@portfolio/scene-mbc-system';
import { mbcHero } from '@portfolio/scene-mbc-hero';
import { saywaveTransform } from '@portfolio/scene-saywave-transform';
import { saywaveReview } from '@portfolio/scene-saywave-review';
import { saywaveOnboarding } from '@portfolio/scene-saywave-onboarding';
import { saywaveVisualizers } from '@portfolio/scene-saywave-visualizers';
import { saywaveHero } from '@portfolio/scene-saywave-hero';
import { sprBranding } from '@portfolio/scene-spr-branding';
import { sprHero } from '@portfolio/scene-spr-hero';
import { sprNavigation } from '@portfolio/scene-spr-navigation';
import { sprTheming } from '@portfolio/scene-spr-theming';
import { sprThemingGrid } from '@portfolio/scene-spr-theming-grid';
import { offsiteHero } from '@portfolio/scene-offsite-hero';
import { offsiteAgent } from '@portfolio/scene-offsite-agent';
import { offsiteBoard } from '@portfolio/scene-offsite-board';
import { offsiteBuild } from '@portfolio/scene-offsite-build';
import { offsiteGuide } from '@portfolio/scene-offsite-guide';
import { offsitePrototype } from '@portfolio/scene-offsite-prototype';
import { offsiteSimHero } from '@portfolio/scene-offsite-sim-hero';
import { offsiteEggs } from '@portfolio/scene-offsite-eggs';
import { offsiteReports } from '@portfolio/scene-offsite-reports';
import { offsiteTeam } from '@portfolio/scene-offsite-team';
import { maxdiffAnswers } from '@portfolio/scene-maxdiff-answers';
import { maxdiffExport } from '@portfolio/scene-maxdiff-export';
import { maxdiffResults } from '@portfolio/scene-maxdiff-results';
import { maxdiffSurvey } from '@portfolio/scene-maxdiff-survey';
import { chartBuilder } from '@portfolio/scene-chart-builder';
import { chartBuilderCharts } from '@portfolio/scene-chart-builder-charts';
import { chartBuilderColumns } from '@portfolio/scene-chart-builder-columns';

import type { Reference } from '../../../tools/reference-format.ts';

/**
 * The original recordings, where this copy of the repo has them. The public copy
 * leaves out the recordings of SimplePractice's product (tools/publish.ts), so its
 * scenes show the coded version alone.
 */
const recordings = import.meta.glob<string>('../../../scenes/*/reference/reference.mp4', { eager: true, query: '?url', import: 'default' });
const recording = (scene: string): string | undefined => recordings[`../../../scenes/${scene}/reference/reference.mp4`];

export type StudioReference = { data: Reference; video?: string; toWorld: (p: Point) => Point };
export type StudioScene = { scene: SceneDefinition; reference?: StudioReference };

export const scenes: StudioScene[] = [
  { scene: gummygrabCapture, reference: { ...gummygrabReference, video: recording('gummygrab-capture') } },
  { scene: gummygrabBoard, reference: { ...boardReference, video: recording('gummygrab-board') } },
  { scene: gummygrabSplit, reference: { ...splitReference, video: recording('gummygrab-split') } },
  // Directed from the extension's behavior: no recording to compare against.
  { scene: gummygrabHero },
  { scene: mbcScheduling, reference: { ...schedulingReference, video: recording('mbc-scheduling') } },
  { scene: mbcScoring, reference: { ...scoringReference, video: recording('mbc-scoring') } },
  { scene: mbcProgress, reference: { ...progressReference, video: recording('mbc-progress') } },
  { scene: mbcSystem },
  // Directed from Figma: no recording to compare against.
  { scene: mbcHero },
  // Directed from Saywave's source: no recording to compare against.
  { scene: saywaveVisualizers },
  { scene: saywaveTransform },
  { scene: saywaveReview },
  { scene: saywaveOnboarding },
  { scene: saywaveHero },
  { scene: sprHero },
  { scene: sprNavigation },
  { scene: sprTheming },
  { scene: sprThemingGrid },
  { scene: sprBranding },
  // Analytics offsite: directed from the itinerary's own art and animations.
  { scene: offsiteHero },
  { scene: offsiteBoard },
  { scene: offsiteAgent },
  { scene: offsiteBuild },
  { scene: offsiteGuide },
  { scene: offsitePrototype },
  { scene: offsiteSimHero },
  { scene: offsiteEggs },
  { scene: offsiteReports },
  { scene: offsiteTeam },
  // MaxDiff survey (Archive): directed from the survey tool's code and its real exports.
  { scene: maxdiffSurvey },
  { scene: maxdiffExport },
  { scene: maxdiffAnswers },
  { scene: maxdiffResults },
  // Chart builder (Archive): directed from the tool's code and Patrick's saved views.
  { scene: chartBuilder },
  { scene: chartBuilderColumns },
  { scene: chartBuilderCharts },
];

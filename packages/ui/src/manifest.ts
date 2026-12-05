// Every component's meta, grouped as on Figma's Components page. The design
// system viewer reads this; a later generator will add prop types and write JSON.
import { meta as experienceIndicator } from './_ExperienceIndicator/experience-indicator.meta.ts';
import { meta as about } from './About/about.meta.ts';
import { meta as afterHoursRoom } from './AfterHoursRoom/after-hours-room.meta.ts';
import { meta as breadcrumbs } from './Breadcrumbs/breadcrumbs.meta.ts';
import { meta as button } from './Button/button.meta.ts';
import { meta as displayControl } from './DisplayControl/display-control.meta.ts';
import { meta as displayControls } from './DisplayControls/display-controls.meta.ts';
import { meta as displayOptions } from './DisplayOptions/display-options.meta.ts';
import { meta as displayRail } from './DisplayRail/display-rail.meta.ts';
import { meta as experienceRow } from './ExperienceRow/experience-row.meta.ts';
import { meta as highlight } from './Highlight/highlight.meta.ts';
import { meta as homeHero } from './HomeHero/home-hero.meta.ts';
import { meta as icon } from './Icon/icon.meta.ts';
import { meta as iconButton } from './IconButton/icon-button.meta.ts';
import { meta as link } from './Link/link.meta.ts';
import { meta as mediaFrame } from './MediaFrame/media-frame.meta.ts';
import { meta as metadataItem } from './MetadataItem/metadata-item.meta.ts';
import { meta as outcomes } from './Outcomes/outcomes.meta.ts';
import { meta as quoteCard } from './QuoteCard/quote-card.meta.ts';
import { meta as pageIntro } from './PageIntro/page-intro.meta.ts';
import { meta as pageProgress } from './PageProgress/page-progress.meta.ts';
import { meta as playerControls } from './PlayerControls/player-controls.meta.ts';
import { meta as projectCard } from './ProjectCard/project-card.meta.ts';
import { meta as projectHero } from './ProjectHero/project-hero.meta.ts';
import { meta as projectIntro } from './ProjectIntro/project-intro.meta.ts';
import { meta as projectNavigationLink } from './ProjectNavigationLink/project-navigation-link.meta.ts';
import { meta as projectPagination } from './ProjectPagination/project-pagination.meta.ts';
import { meta as sectionHeading } from './SectionHeading/section-heading.meta.ts';
import { meta as siteFooter } from './SiteFooter/site-footer.meta.ts';
import { meta as sidePanel } from './SidePanel/side-panel.meta.ts';
import { meta as siteHeader } from './SiteHeader/site-header.meta.ts';
import { meta as siteMenu } from './SiteMenu/site-menu.meta.ts';
import { meta as storySection } from './StorySection/story-section.meta.ts';
import { meta as tooltip } from './Tooltip/tooltip.meta.ts';
import type { ComponentMeta } from './meta.ts';

export type ManifestGroup = { title: string; components: ComponentMeta[] };

export const manifest: ManifestGroup[] = [
  { title: 'Icons', components: [icon] },
  { title: 'Controls', components: [button, iconButton, displayControl, tooltip] },
  { title: 'Navigation', components: [link, breadcrumbs, projectNavigationLink] },
  { title: 'Content and media', components: [sectionHeading, metadataItem, mediaFrame, playerControls] },
  { title: 'Site patterns', components: [siteHeader, siteMenu, sidePanel, siteFooter, displayControls, displayRail, displayOptions, homeHero, about, experienceRow, projectCard, projectIntro, projectHero, highlight, outcomes, quoteCard, storySection, projectPagination, pageIntro, pageProgress, afterHoursRoom] },
  { title: 'Internal', components: [experienceIndicator] },
];

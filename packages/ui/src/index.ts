// Portfolio components, named exactly like their Figma components. Each lives in
// its own folder: Name.tsx, name.css and name.meta.ts. Metadata for the design
// system viewer and agents is in ./manifest.ts.
export { About, type AboutProps } from './About/About.tsx';
export { AfterHoursRoom, type AfterHoursRoomId, type AfterHoursRoomProps } from './AfterHoursRoom/AfterHoursRoom.tsx';
export { Breadcrumbs, type BreadcrumbsProps } from './Breadcrumbs/Breadcrumbs.tsx';
export { Button, type ButtonProps } from './Button/Button.tsx';
export { DisplayControl, type DisplayControlProps } from './DisplayControl/DisplayControl.tsx';
export { DisplayControls } from './DisplayControls/DisplayControls.tsx';
export { useTypeface } from './DisplayControls/useTypeface.tsx';
export { DisplayOptions } from './DisplayOptions/DisplayOptions.tsx';
export { DisplayRail } from './DisplayRail/DisplayRail.tsx';
export { useChrome, type Chrome } from './behaviors/useChrome.ts';
export { ExperienceRow, type ExperienceRowProps } from './ExperienceRow/ExperienceRow.tsx';
export { Highlight, type HighlightProps } from './Highlight/Highlight.tsx';
export { HomeHero, type HomeHeroProps } from './HomeHero/HomeHero.tsx';
export { Icon } from './Icon/Icon.tsx';
export { FileIcon } from './Icon/drawn.tsx';
export { ICON_NAMES, type IconName } from './Icon/paths.ts';
export { IconButton, type IconButtonProps } from './IconButton/IconButton.tsx';
export { Link, type LinkProps } from './Link/Link.tsx';
export { MediaFrame, type MediaFrameProps } from './MediaFrame/MediaFrame.tsx';
export { MetadataItem, type MetadataItemProps } from './MetadataItem/MetadataItem.tsx';
// Not in the manifest: Music stays out of the design system docs for now.
// MusicControlView draws still states for the studio's music view.
export { MusicControl, MusicControlView, type MusicControlProps, type MusicControlViewProps, type MusicPlace } from './MusicControl/MusicControl.tsx';
export { CHANNELS, channelName, isChannel, type Channel } from './music/channels.ts';
export { Outcomes, type OutcomesProps } from './Outcomes/Outcomes.tsx';
export { QuoteCard, type QuoteCardProps } from './QuoteCard/QuoteCard.tsx';
export { PageIntro, type PageIntroProps } from './PageIntro/PageIntro.tsx';
export { PageProgress, type PageProgressProps } from './PageProgress/PageProgress.tsx';
export { PlayerControls, PlayerControlsLoading, type PlayerControlsLoadingProps, type PlayerControlsProps } from './PlayerControls/PlayerControls.tsx';
export { ProjectCard, type ProjectCardProps } from './ProjectCard/ProjectCard.tsx';
export { ProjectHero, type ProjectHeroProps } from './ProjectHero/ProjectHero.tsx';
export { heroOnScreen, receiveHero, releaseHero } from './behaviors/heroTransition.ts';
export { ProjectIntro, type ProjectIntroProps } from './ProjectIntro/ProjectIntro.tsx';
export { ProjectNavigationLink, type ProjectNavigationLinkProps } from './ProjectNavigationLink/ProjectNavigationLink.tsx';
export { ProjectPagination } from './ProjectPagination/ProjectPagination.tsx';
export { SectionHeading, type SectionHeadingProps } from './SectionHeading/SectionHeading.tsx';
export { SiteFooter, type SiteFooterProps } from './SiteFooter/SiteFooter.tsx';
export { SidePanel, type SidePanelProps } from './SidePanel/SidePanel.tsx';
export { SiteHeader, type SiteHeaderProps } from './SiteHeader/SiteHeader.tsx';
export { SiteMenu, type SiteMenuProps } from './SiteMenu/SiteMenu.tsx';
export { StorySection, type StorySectionProps } from './StorySection/StorySection.tsx';
export { Tooltip } from './Tooltip/Tooltip.tsx';

export { DemoPlayback, demoTiming, useSceneNearView, type DemoPlaybackProps, type DemoTiming, type SceneLoad } from './demo/DemoPlayback.tsx';
export { setSceneStylesheets } from './demo/sceneStylesheets.ts';
export { DemoStill, type DemoStillData, type DemoStillImage, type DemoStillImageSet, type DemoStillProps } from './demo/DemoStill.tsx';
export { HeroPlayback, type HeroLift, type HeroPlaybackProps } from './demo/HeroPlayback.tsx';
export { STILL_CARD_WIDTHS, StillStage, stillMoments, stillShot, type StillPlace } from './demo/StillStage.tsx';
export { VideoPlayback, type VideoPlaybackProps } from './demo/VideoPlayback.tsx';
export { PlaybackCoordinator, usePlaybackCoordinator } from './demo/PlaybackCoordinator.tsx';
export { music, GENRES, GENRE_NAMES, type Genre, type Library, type NowPlaying, type RecordedTrack } from './music/music.ts';
export { useMusic, useMusicGenre, useNowPlaying } from './music/useMusic.ts';
export { Action, LinkProvider, type ActionProps, type LinkComponent } from './behaviors/Action.tsx';
export { useTooltip } from './behaviors/useTooltip.ts';
export { useRadioGroup } from './behaviors/useRadioGroup.ts';
export { useMediaQuery, useReducedMotion, useCanHover } from './behaviors/useMediaQuery.ts';
export { LOADING_PULSE } from './behaviors/loadingPulse.ts';
export * from './settings/displaySettings.ts';
export { DisplaySettingsProvider, useDisplaySettings, useOptionalDisplaySettings, type DisplaySettingsValue } from './settings/DisplaySettings.tsx';
export { cx } from './cx.ts';
export { figmaUrl, FIGMA_FILE, type ComponentMeta } from './meta.ts';

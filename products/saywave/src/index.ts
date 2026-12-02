import '@fontsource-variable/inter';
import '@portfolio/demo-engine/look.css';
import './tailwind.generated.css';
import './colors.css';
import './base.css';
import './review/review.css';
import './onboarding/onboarding.css';

export { SaywaveOverlay, type SaywaveOverlayProps } from './SaywaveOverlay.tsx';
export { ReviewWindow, REVIEW_WINDOW, type ReviewBlock, type ReviewCaret, type ReviewTarget, type ReviewText, type ReviewWindowProps } from './review/ReviewWindow.tsx';
export { placeSelectionToolbar, type SelectionRect } from './review/selectionToolbarPlacement.ts';
export type { ToolbarTarget } from './review/SelectionToolbar.tsx';
export { RecordingPill, type PillPhase, type PillTarget, type PillVisualizer, type RecordingPillProps } from './RecordingPill.tsx';
export { MenuPopover, sizeForMenu, type MenuPopoverProps, type OverlayMenu } from './MenuPopover.tsx';
export { MoreOptionsMenu, type MoreMenuTarget, type MoreOptionsMenuProps } from './MoreOptionsMenu.tsx';
export { AppearanceMenuContent, type AppearanceMenuContentProps, type AppearanceTarget, type ThemeMode } from './AppearanceMenuContent.tsx';
export { RefinementMenuContent, type RefinementMenuContentProps, type TransformTarget } from './RefinementMenuContent.tsx';
export { VisualizerCanvas, ProcessingLoader } from './visualizer/VisualizerCanvas.tsx';
export { IntroTapeVisualizer, LiveVisualizer, LoaderVisualizer, PreviewVisualizer, LIVE_CANVAS, PREVIEW_CANVAS, type Presentation, type VisualizerSource } from './visualizer/sources.ts';
export { GettingStartedPage, type GettingStartedPageProps } from './onboarding/GettingStartedPage.tsx';
export { OnboardingWindow, type OnboardingWindowProps } from './onboarding/OnboardingWindow.tsx';
export { INTRO_BAND, INTRO_TAPE_SPEED } from './onboarding/IntroVisualizer.tsx';
export type { PrimaryButtonState } from './onboarding/OnboardingFrame.tsx';
export {
  MODEL_PRESENTATION,
  ONBOARDING_WINDOW,
  WINDOW_RESIZE_SECONDS,
  typedCharacters,
  typingSeconds,
  windowHeightAt,
  type ModelInstallJob,
  type OnboardingBranch,
  type OnboardingScreen,
  type OnboardingTryPhase,
  type OnboardingWhisperModelId,
} from './onboarding/wizard.ts';
export { FPS, frameOf } from './visualizer/replay.ts';
export { scriptedVoice, type Utterance, type VoiceTrack, type WordTiming } from './voice.ts';
export { at, overlayEase, tailwindEase, tween, type Tween } from './motion.ts';
export * from './sample.ts';

// The product's own constants, so scenes lay out with the app's numbers.
export { EXPANDED_PILL, COLLAPSED_PILL, MENU, MOTION, OVERLAY_WINDOW, PILL, getDefaultPillCenter, type OverlayLayout } from './vendor/common/overlayGeometry.ts';
export { OVERLAY_PALETTE_ROSTER, OVERLAY_VISUALIZER_ROSTER } from './vendor/common/overlayAppearance.ts';
export { RECORDING_ACTION_COPY, MENU_BAR_START_LABEL } from './vendor/common/recordingActionCopy.ts';
export { TRANSITION_DURATION } from './vendor/renderer/components/functional/visualizer/transitionCore.ts';
export { getPalette, paletteSwatchColor, type ThemeName } from './vendor/renderer/components/functional/visualizer/visualizerCore.ts';
export type { VisualizerPaletteId, VisualizerStyleId } from './vendor/common/types/visualizer.ts';
export type { VoiceFeatures } from './vendor/common/voiceFeatures.ts';

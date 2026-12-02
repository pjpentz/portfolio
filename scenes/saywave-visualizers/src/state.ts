import { cursorShown, HOVER_LEAD, hoverTracker, smooth, toggleAt, type CursorWindow, type HoverWindow, type Script } from '@portfolio/demo-engine';
import {
  LiveVisualizer,
  LoaderVisualizer,
  PreviewVisualizer,
  scriptedVoice,
  SHORTCUTS,
  visualizersVideo as sample,
  type AppearanceMenuContentProps,
  type MenuPopoverProps,
  type MoreMenuTarget,
  type MoreOptionsMenuProps,
  type OverlayLayout,
  type OverlayMenu,
  type PillPhase,
  type RecordingPillProps,
  type Tween,
  type VisualizerPaletteId,
  type VisualizerStyleId,
} from '@portfolio/ui-saywave';
import { EXPAND_MS, script, SPEECH, VOICE } from './script.ts';

const time = (ref: string) => script.time(ref);

/** Hover follows intent, like the engine's own: see hoverTracker. */
const hover = hoverTracker(script);

// Moments the product state changes, read once from the timeline.
const PILL_IN = time('pillIn');
const EXPAND = time('expand.end');
const PICK_PIXEL = time('pickPixel.end');
const PICK_COBALT = time('pickCobalt.end');
const MENU_CLOSE = time('closeMenu');
/** ⌥ Space: recording stops and the loader mounts. */
const STOP = time('insert');
const PILL_OUT = time('pillOut');
const GONE = time('pillOut.end');

/** The overlay's hover: the cursor over the pill or its menu, and always while a menu is open. */
const PILL_HOVER: HoverWindow[] = [
  [script.get('move:pill.more').end - HOVER_LEAD, EXPAND],
  [script.get('toMore').end - HOVER_LEAD, MENU_CLOSE],
];

/**
 * The cursor shows only while the hand is on the mouse: from the move to ⋮
 * until the click that closes Appearance. Then it fades where it is, so Pixel
 * prints and ⌥ Space stops the take with no pointer on screen.
 */
const CURSOR_SHOWN: CursorWindow[] = [[script.get('move:pill.more').start, time('closeMenu.end')]];
export const cursorOpacity = (t: number) => cursorShown(CURSOR_SHOWN, t);

/** Which menu is open, since when, and the one it replaced. */
const MENUS: { menu: OverlayMenu; from: number; to: number; previous: OverlayMenu | null }[] = [
  { menu: 'more', from: time('openMore.end'), to: EXPAND, previous: null },
  { menu: 'more', from: time('openMoreExpanded.end'), to: time('openAppearance.end'), previous: null },
  { menu: 'appearance', from: time('openAppearance.end'), to: MENU_CLOSE, previous: 'more' },
];
const APPEARANCE_MOUNT = time('openAppearance.end');

// The take: one scripted voice, read by every canvas.
export const voice = scriptedVoice([SPEECH.opening, SPEECH.onPixel], VOICE);

// Saywave starts a new live canvas whenever the style changes, so the take is
// Classic until Pixel is picked, then Pixel.
const opening = new LiveVisualizer({ styleId: 'classicTape', start: PILL_IN, voice, presentation: t => (t < EXPAND ? 'compact' : 'tape'), seed: 'v01-opening' });
/**
 * Seeded so one pixel character, the invader, comes out of the write head as he
 * says "blue" and rides the tape through "option." No other character, and never
 * the note, shows on this take. It is still on the tape at ⌥ Space, so the
 * loader adopts it as the parade's first guest.
 */
const chosen = new LiveVisualizer({ styleId: 'pixel', start: PICK_PIXEL, voice, presentation: () => 'tape', seed: 'v01-pixel-62' });
const chosenLoader = new LoaderVisualizer({ styleId: 'pixel', start: STOP, from: chosen, presentation: 'tape' });
const previews = Object.fromEntries(
  (['classicTape', 'stitches', 'pixel', 'braid'] as const).map(styleId => [
    styleId,
    new PreviewVisualizer({ styleId, mount: APPEARANCE_MOUNT, presentation: 'tape', animate: t => hover.at(`appearance.style.${styleId}`, t).on }),
  ]),
) as Record<VisualizerStyleId, PreviewVisualizer>;

/** The card under the cursor, or none. */
function activePreviewStyle(t: number): VisualizerStyleId | null {
  for (const styleId of ['classicTape', 'stitches', 'pixel', 'braid'] as const) if (hover.at(`appearance.style.${styleId}`, t).on) return styleId;
  return null;
}

/**
 * Scene state at time t, derived only from the timeline. Mirrors the product:
 * the menus act on mouse up, MenuPopover closes on pointer down outside it, and
 * the pill keeps its hover while a menu is open.
 */
export function sceneState(s: Script, t: number) {
  const layout: OverlayLayout = t >= EXPAND ? 'expanded' : 'collapsed';
  const styleId: VisualizerStyleId = t >= PICK_PIXEL ? sample.chosen.styleId : sample.opening.styleId;
  const paletteId: VisualizerPaletteId = t >= PICK_COBALT ? sample.chosen.paletteId : sample.opening.paletteId;
  const phase: PillPhase = t < STOP ? 'recording' : t < PILL_OUT ? 'processing' : 'exiting';
  const seconds = Math.max(0, Math.floor(Math.min(t, STOP) - PILL_IN));
  const stopped: Tween = { on: t >= STOP, since: t >= STOP ? t - STOP : Infinity };

  const pill: Omit<RecordingPillProps, 'visualizer'> & { visible: boolean } = {
    visible: t >= PILL_IN && t < GONE,
    phase,
    layout,
    layoutSince: t >= EXPAND ? t - EXPAND : Infinity,
    layoutMs: EXPAND_MS,
    presence: t < PILL_OUT ? { on: true, since: t - PILL_IN } : { on: false, since: t - PILL_OUT },
    hover: toggleAt(PILL_HOVER, t),
    stopped,
    seconds,
    // Polish is on: the chip reads "Polish (GPT-5.6 Luna)" when the hover shows it.
    refinementLabel: sample.transform.name,
    modelLabel: sample.transform.model,
    transformsAvailable: true,
    controlHover: name => hover.at(name, t),
  };

  const open = MENUS.find(m => t >= m.from && t < m.to);
  const menu: Omit<MenuPopoverProps, 'children'> | null = open
    ? { menu: open.menu, layout, previous: open.previous, age: t - open.from, promptCount: 4, transformsAvailable: true }
    : null;
  const more: MoreOptionsMenuProps = {
    layout,
    // The menu's Transform row names the transform alone, as the app's does.
    refinementSummary: sample.transform.name,
    transformsAvailable: true,
    insertShortcut: SHORTCUTS.stopInsert,
    reviewShortcut: SHORTCUTS.stopReview,
    cancelShortcut: SHORTCUTS.cancel,
    rowHover: (name: MoreMenuTarget) => hover.at(name, t),
  };
  const appearance: Omit<AppearanceMenuContentProps, 'effectiveTheme' | 'previews' | 't'> & { previews: typeof previews } = {
    layout,
    themePreference: 'system',
    styleId,
    previousStyleId: t >= PICK_PIXEL ? sample.opening.styleId : undefined,
    styleSince: t >= PICK_PIXEL ? t - PICK_PIXEL : Infinity,
    paletteId,
    activePreviewStyle: activePreviewStyle(t),
    previews,
    controlHover: name => hover.at(name, t),
  };

  // The paste lands in one frame. The loop's editorial clear puts the caret back
  // at the start and fades the text, so the last frame matches the first.
  const pasted = s.done('paste', t) && !s.done('clear', t);
  const clearing = s.started('clear', t);
  const caretSince = clearing ? time('clear') : pasted ? time('paste') : 0;

  return {
    pill,
    visualizer: { live: t < PICK_PIXEL ? opening : chosen, loader: chosenLoader, paletteId },
    menu,
    more,
    appearance,
    textBox: { text: pasted ? sample.inserted : '', clearing, opacity: 1 - s.progress('clear', t, smooth), caretSince },
  };
}

export type SceneState = ReturnType<typeof sceneState>;

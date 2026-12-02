import { target } from '@portfolio/demo-engine/react';
import { ArrowLeft } from './lucide.tsx';
import { at, tailwindEase, tween, type Tween } from './motion.ts';
import { OVERLAY_PALETTE_ROSTER, OVERLAY_VISUALIZER_ROSTER } from './vendor/common/overlayAppearance.ts';
import type { OverlayLayout } from './vendor/common/overlayGeometry.ts';
import { paletteSwatchColor, type ThemeName, type VisualizerPaletteId, type VisualizerStyleId } from './vendor/renderer/components/functional/visualizer/visualizerCore.ts';
import type { PreviewVisualizer } from './visualizer/sources.ts';
import { VisualizerCanvas } from './visualizer/VisualizerCanvas.tsx';

export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Cursor targets. Scripts aim at these names; keep them stable.
 *  - appearance.back
 *  - appearance.theme.light | .dark | .system
 *  - appearance.color.<palette id>, e.g. appearance.color.bloom (Ink & Cobalt)
 *  - appearance.style.<style id>, e.g. appearance.style.pixel
 */
export type AppearanceTarget = 'appearance.back' | `appearance.theme.${ThemeMode}` | `appearance.color.${VisualizerPaletteId}` | `appearance.style.${VisualizerStyleId}`;

export type AppearanceMenuContentProps = {
  layout: OverlayLayout;
  themePreference: ThemeMode;
  effectiveTheme: ThemeName;
  styleId: VisualizerStyleId;
  /** The style selected before `styleId`, while its card fades back over 120 ms. */
  previousStyleId?: VisualizerStyleId;
  /** Seconds since `styleId` was chosen. */
  styleSince?: number;
  paletteId: VisualizerPaletteId;
  /** The card under the pointer: its preview plays in color and its ring shows. */
  activePreviewStyle: VisualizerStyleId | null;
  /** One preview per style. Null skips the canvases, for the engine's measuring copies. */
  previews: Record<VisualizerStyleId, PreviewVisualizer> | null;
  /** Scene time, for the previews. */
  t: number;
  /** Hover on a control, by target name, for the back arrow's 120 ms fade. */
  controlHover?: (name: AppearanceTarget) => Tween;
};

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const REST = at(false);

/**
 * Saywave's AppearanceMenuContent (TranscriptionWindowV2/AppearanceMenuContent.tsx),
 * props-only: the hovered card comes in as `activePreviewStyle` instead of
 * mouse events, and the previews replay from time.
 */
export function AppearanceMenuContent({ layout, themePreference, effectiveTheme, styleId, previousStyleId, styleSince = Infinity, paletteId, activePreviewStyle, previews, t, controlHover }: AppearanceMenuContentProps) {
  const back = tween(controlHover?.('appearance.back') ?? REST, 120, tailwindEase);
  // Cards fade their background over 120 ms when the selection moves.
  const selection = tween({ on: true, since: styleSince }, 120, tailwindEase);
  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex h-6 items-center gap-1">
        <span
          className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-text-icon-3 transition-colors duration-[120ms] hover:bg-secondary-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5"
          style={{ backgroundColor: back > 0 ? `rgb(var(--color-secondary-1) / ${back})` : undefined }}
          {...target('appearance.back', 'pointingHand')}
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
        </span>
        <h2 className="text-[14px] font-normal leading-5 text-text-icon-5">Appearance</h2>
      </div>

      <div className="flex h-[52px] w-[320px] gap-1">
        <div className="h-[52px] w-[158px]">
          <span className="block h-4 text-[12px] font-medium leading-4 text-text-icon-3">Theme</span>
          <div className="mt-1 flex h-8 w-[156px] rounded-lg bg-secondary-1 p-1">
            {THEME_OPTIONS.map(option => {
              const active = themePreference === option.value;
              return (
                <span
                  key={option.value}
                  className={`h-6 flex-1 rounded-md text-[11px] leading-4 transition-colors duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5 ${
                    active ? 'bg-primary-1 font-medium text-text-icon-1' : 'font-normal text-text-icon-3'
                  }`}
                  style={BUTTON_TEXT}
                  {...target(`appearance.theme.${option.value}`, 'pointingHand')}
                >
                  {option.label}
                </span>
              );
            })}
          </div>
        </div>
        <div className="h-[52px] w-[158px]">
          <span className="block h-4 text-[12px] font-medium leading-4 text-text-icon-3">Color</span>
          <div className="mt-1 flex h-8 items-center gap-2">
            {OVERLAY_PALETTE_ROSTER.map(palette => (
              <span
                key={palette}
                className={`flex h-6 w-6 items-center justify-center rounded-full ring-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5 ${
                  paletteId === palette ? 'ring-[1.5px] ring-border-5' : 'ring-1 ring-transparent'
                }`}
                {...target(`appearance.color.${palette}`, 'pointingHand')}
              >
                <span className="h-4 w-4 rounded-full" style={{ backgroundColor: paletteSwatchColor(palette, effectiveTheme) }} />
              </span>
            ))}
          </div>
        </div>
      </div>

      <section className="min-h-0 flex-1">
        <h3 className="mb-2 text-[12px] font-medium leading-4 text-text-icon-3">Visualizer</h3>
        <div className="grid grid-cols-2 gap-2">
          {OVERLAY_VISUALIZER_ROSTER.map(style => {
            const selected = styleId === style.styleId;
            const active = selected || activePreviewStyle === style.styleId;
            // The background crossfade between secondary-1 and container-1 on a selection change.
            const container = selected ? selection : style.styleId === previousStyleId ? 1 - selection : null;
            const background = container !== null && selection < 1 ? `color-mix(in srgb, rgb(var(--color-container-1)) ${container * 100}%, rgb(var(--color-secondary-1)))` : undefined;
            const preview = previews?.[style.styleId];
            return (
              <span
                key={style.styleId}
                className={`flex h-[80px] min-w-0 flex-col gap-1 rounded-lg p-3 text-left ring-inset transition-colors duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5 ${
                  selected ? 'bg-container-1 ring-[1.25px] ring-border-5' : `bg-secondary-1 ring-[1.25px] ${activePreviewStyle === style.styleId ? 'ring-border-4' : 'ring-transparent'}`
                }`}
                style={{ backgroundColor: background }}
                {...target(`appearance.style.${style.styleId}`, 'pointingHand')}
              >
                {preview ? (
                  <VisualizerCanvas
                    source={preview}
                    t={t}
                    paletteId={active ? paletteId : 'mono'}
                    theme={effectiveTheme}
                    className="block h-8 w-full"
                  />
                ) : (
                  <span className="block h-8 w-full" />
                )}
                <span className={`w-full truncate text-[12px] leading-4 ${active ? 'font-medium text-text-icon-5' : 'font-normal text-text-icon-3'}`}>{style.label}</span>
              </span>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/** A <button>'s own centering, which the spans standing in for buttons have to set. */
const BUTTON_TEXT = { display: 'flex', alignItems: 'center', justifyContent: 'center' } as const;

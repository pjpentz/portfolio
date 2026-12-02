import { target } from '@portfolio/demo-engine/react';
import { useLayoutEffect, useRef, type ReactElement } from 'react';
import { at, mix, overlayEase, tailwindEase, tween, type Tween } from './motion.ts';
import { IconCheck, IconChevronDown, IconEllipsisVertical, IconSquareFilled, IconX } from './vendor/renderer/components/ui/icons.tsx';
import { COLLAPSED_PILL, EXPANDED_PILL, MOTION, PILL, VISUALIZER_CANVAS, type OverlayLayout } from './vendor/common/overlayGeometry.ts';
import { getRecordingTimerHorizontalScale } from './vendor/common/overlayGeometry.ts';
import type { ThemeName, VisualizerPaletteId } from './vendor/renderer/components/functional/visualizer/visualizerCore.ts';
import type { LiveVisualizer, LoaderVisualizer } from './visualizer/sources.ts';
import { ProcessingLoader, VisualizerCanvas } from './visualizer/VisualizerCanvas.tsx';

/** useTranscriptionV2's phases while the pill is on screen. */
export type PillPhase = 'starting' | 'recording' | 'processing' | 'finalizing' | 'exiting';

/** What the pill's canvas layer shows: the live canvas while recording, the loader after. */
export type PillVisualizer = {
  live: LiveVisualizer | null;
  loader: LoaderVisualizer | null;
  /** Scene time, for the canvases. */
  t: number;
  paletteId: VisualizerPaletteId;
  theme: ThemeName;
};

export type RecordingPillProps = {
  phase: PillPhase;
  layout: OverlayLayout;
  /** Seconds since the layout last changed: width, height and the visualizer mask follow in `layoutMs`. */
  layoutSince: number;
  /**
   * How long a layout change takes, in ms. The app's is MOTION.base, 200. A demo
   * may slow it so the expand reads at a zoom.
   */
  layoutMs?: number;
  /** On once entered; off while exiting. 220 ms fade and scale from 96%. */
  presence: Tween;
  /** The overlay's hover (cursor over the pill or its menu, or a menu open). */
  hover: Tween;
  /** On once recording stops (phase leaves recording): review and insert fade to 40% over 150 ms. */
  stopped?: Tween;
  /** Recording time in whole seconds, frozen once recording stops. */
  seconds: number | null;
  visualizer: PillVisualizer | null;
  /** The selected transform's name, or "No transform". */
  refinementLabel: string;
  /** The selected transform's model, or null when none is selected. */
  modelLabel: string | null;
  transformsAvailable: boolean;
  /** Hover on one control, by target name. */
  controlHover?: (name: PillTarget) => Tween;
  /** False for a decorative copy: no cursor targets, so names stay unique. */
  targets?: boolean;
  /** A box-shadow in place of the app's own, for a pill shown as a card's float. Its hairline stays the pill's border. */
  shadow?: string;
  /**
   * One control's Tooltip, as the app shows it 400 ms into a hover: its label and
   * whether it's up. The scene decides when. Omit for none.
   */
  tooltip?: { target: PillTarget; label: string; shown: Tween };
};

/**
 * Cursor targets. Scripts aim at these names; keep them stable.
 *  - pill: the pill body (arrow cursor)
 *  - pill.more: ⋮ More options
 *  - pill.transform: the transform chip
 *  - pill.cancel, pill.review, pill.insert: the expanded pill's buttons
 */
export type PillTarget = 'pill' | 'pill.more' | 'pill.transform' | 'pill.cancel' | 'pill.review' | 'pill.insert';

const REST = at(false);

/** A background that CSS would fade in from transparent. */
const fadeIn = (color: string, p: number) => (p <= 0 ? undefined : `rgb(var(${color}) / ${p})`);
/** A background that CSS would cross-fade from one color to another. */
const fadeBetween = (from: string, to: string, p: number) => (p <= 0 ? undefined : `color-mix(in srgb, rgb(var(${to})) ${p * 100}%, rgb(var(${from})))`);

/** RecordingTimer's m:ss, in the timer's own inline typography. */
function RecordingTimer({ seconds }: { seconds: number }) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return (
    <span
      style={{
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        fontSize: 12,
        fontWeight: 500,
        letterSpacing: '0.625px',
        fontVariantNumeric: 'tabular-nums',
        display: 'inline-block',
        whiteSpace: 'nowrap',
        transform: `scaleX(${getRecordingTimerHorizontalScale(seconds)})`,
        transformOrigin: 'center',
      }}
    >
      {`${m}:${String(s).padStart(2, '0')}`}
    </span>
  );
}

/** The app's Tooltip keeps this far from the overlay window's edge when it nudges a label inside. */
const EDGE_MARGIN = 4;

/**
 * The product wraps each control in a Tooltip (components/ui/Tooltip.tsx). The
 * relative flex span stays for layout, and when the scene shows a tooltip its
 * label is drawn with the app's classes. Like the app, a label that would leave
 * the overlay window is nudged back inside, measured in a layout effect.
 */
function TooltipSlot({ children, tooltip }: { children: ReactElement; tooltip?: { label: string; shown: Tween } }) {
  const tip = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = tip.current;
    const root = element?.closest('.overlay-root');
    if (!element || !root) return;
    element.style.marginLeft = '';
    const scale = element.getBoundingClientRect().width / (element.offsetWidth || 1);
    const rect = element.getBoundingClientRect();
    const bounds = root.getBoundingClientRect();
    const overflowRight = rect.right - (bounds.right - EDGE_MARGIN * scale);
    const overflowLeft = bounds.left + EDGE_MARGIN * scale - rect.left;
    const shift = overflowRight > 0 ? -overflowRight : overflowLeft > 0 ? overflowLeft : 0;
    if (shift !== 0) element.style.marginLeft = `${shift / scale}px`;
  }, [tooltip?.label, tooltip?.shown.on]);
  return (
    <span className="relative flex">
      {children}
      {tooltip && (
        <span
          ref={tip}
          role="tooltip"
          className="pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-primary-1 px-2 py-1 text-[11px] font-normal leading-4 text-text-icon-1 shadow-lg bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2"
          style={{ opacity: tween(tooltip.shown, 120, tailwindEase) }}
        >
          {tooltip.label}
        </span>
      )}
    </span>
  );
}

/**
 * Saywave's RecordingPill (TranscriptionWindowV2/RecordingPill.tsx), props-only.
 * Same markup, classes and geometry; buttons are spans, and every CSS
 * transition is computed from the time props with the product's durations and
 * easing. Tooltips are drawn only when a scene asks for one.
 */
/** The pill's drop shadow in the app. */
const APP_SHADOW = '0 4px 4px -4px rgba(7,41,73,.08), 0 12px 20px -16px rgba(7,41,73,.2), 0 16px 24px -16px rgba(7,41,73,.08)';

export function RecordingPill({ phase, layout, layoutSince, layoutMs = MOTION.base, presence, hover, stopped, seconds, visualizer, refinementLabel, modelLabel, transformsAvailable, controlHover, targets = true, tooltip, shadow = APP_SHADOW }: RecordingPillProps) {
  const collapsed = layout === 'collapsed';
  const processing = phase !== 'starting' && phase !== 'recording';
  const finalizing = phase === 'finalizing' || phase === 'exiting';
  const transformLabel = refinementLabel === 'No refinement' ? 'No transform' : refinementLabel;
  const name = (n: PillTarget, cursor?: 'pointingHand') => (targets ? target(n, cursor) : {});
  const control = (n: PillTarget) => controlHover?.(n) ?? REST;

  // Width, height and the mask move together over layoutMs.
  const layoutEase = overlayEase(Math.min(1, (layoutSince * 1000) / layoutMs));
  const expanded = collapsed ? 1 - layoutEase : layoutEase;
  const width = mix(PILL.collapsed.width, PILL.expanded.width, expanded);
  // Demo polish over the app: while the pill grows, the right-hand controls ride
  // its right edge and the controls fade in over the second half, so nothing sits
  // outside the pill. The app draws them at their final offsets at once. At rest
  // both are exactly the app's.
  const fromRight = (x: number) => width - (PILL.expanded.width - x);
  const controlsShown = Math.min(1, Math.max(0, (expanded - 0.5) / 0.5));
  const shown = tween(presence, MOTION.exit);
  const hovered = tween(hover, 150);
  const revealed = tween(hover, 150, tailwindEase);
  // Review and insert disable when recording stops and fade to 40% over 150 ms.
  const disabled = tween(stopped ?? at(phase !== 'recording'), 150, tailwindEase);

  return (
    <section
      data-overlay-pill={layout}
      data-overlay-phase={phase}
      className="recording-pill absolute left-1/2 top-1/2 cursor-move overflow-visible rounded-[39px] border-[0.5px] border-[rgba(153,153,153,0.5)] bg-container-1 text-text-icon-5"
      style={{
        width,
        height: mix(PILL.collapsed.height, PILL.expanded.height, expanded),
        boxShadow: shadow,
        opacity: shown,
        transform: `translate(-50%, -50%) scale(${mix(0.96, 1, shown)})`,
      }}
      {...name('pill')}
    >
      <div
        className="pointer-events-none absolute h-12 overflow-hidden"
        style={{
          left: mix(COLLAPSED_PILL.visualizerX, EXPANDED_PILL.visualizerX, expanded),
          top: mix(COLLAPSED_PILL.visualizerTop, 0, expanded),
          width: mix(COLLAPSED_PILL.visualizerWidth, EXPANDED_PILL.visualizerWidth, expanded),
          opacity: 1 - hovered,
        }}
      >
        <div
          className="absolute left-0 top-0 h-12 w-[182px]"
          style={{
            transform: `translateX(${mix(COLLAPSED_PILL.visualizerWidth / 2 - VISUALIZER_CANVAS.width / 2, EXPANDED_PILL.visualizerWidth - VISUALIZER_CANVAS.width, expanded)}px)`,
          }}
        >
          {visualizer && (processing
            ? visualizer.loader && <ProcessingLoader source={visualizer.loader} t={visualizer.t} paletteId={visualizer.paletteId} theme={visualizer.theme} className="h-12 w-[182px]" />
            : visualizer.live && <VisualizerCanvas source={visualizer.live} t={visualizer.t} paletteId={visualizer.paletteId} theme={visualizer.theme} className="h-12 w-[182px]" />)}
        </div>
      </div>

      {!collapsed && (
        <div className="no-drag absolute top-3 h-6 w-6" style={{ left: EXPANDED_PILL.cancelX }}>
          <TooltipSlot>
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full text-text-icon-2 transition-colors duration-[120ms] hover:bg-secondary-1 disabled:cursor-default disabled:opacity-35"
              style={{ backgroundColor: fadeIn('--color-secondary-1', tween(control('pill.cancel'), 120, tailwindEase)), opacity: (finalizing ? 0.35 : 1) * controlsShown }}
              {...name('pill.cancel', 'pointingHand')}
            >
              <IconX />
            </span>
          </TooltipSlot>
        </div>
      )}

      <div
        className="no-drag absolute h-6 w-6 transition-opacity duration-150"
        style={{ left: collapsed ? 20 : EXPANDED_PILL.moreX, top: collapsed ? 8 : 12, opacity: revealed }}
      >
        <TooltipSlot>
          <span
            data-overlay-menu-trigger="more"
            className="flex h-6 w-6 items-center justify-center rounded-full text-text-icon-2 hover:bg-secondary-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5"
            style={{ backgroundColor: control('pill.more').on ? 'rgb(var(--color-secondary-1))' : undefined }}
            {...name('pill.more', 'pointingHand')}
          >
            <IconEllipsisVertical />
          </span>
        </TooltipSlot>
      </div>

      {!collapsed && transformsAvailable && (
        <div
          className="no-drag absolute top-3 h-6 transition-opacity duration-150"
          style={{ left: EXPANDED_PILL.dropdownX, width: EXPANDED_PILL.dropdownWidth, opacity: revealed }}
        >
          <span
            data-overlay-menu-trigger="refinement"
            className={`flex h-6 min-w-0 max-w-[156px] items-center gap-1 rounded px-1.5 hover:bg-secondary-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5 ${modelLabel ? 'w-[156px]' : 'w-fit'}`}
            style={{ backgroundColor: control('pill.transform').on ? 'rgb(var(--color-secondary-1))' : undefined }}
            {...name('pill.transform', 'pointingHand')}
          >
            <span className={`min-w-0 truncate text-left text-[12px] font-medium leading-4 ${modelLabel ? 'flex-1' : 'flex-none'}`}>
              <span className="text-text-icon-4">{transformLabel}</span>
              {modelLabel && (
                <>
                  {' '}
                  <span className="text-text-icon-3">({modelLabel})</span>
                </>
              )}
            </span>
            <IconChevronDown className="flex-none text-text-icon-3" size={10} />
          </span>
        </div>
      )}

      {!collapsed && (
        <div
          className="pointer-events-none absolute top-0 flex h-12 items-center justify-center overflow-hidden text-[12px] font-medium tracking-[0.625px] text-text-icon-3"
          style={{ left: fromRight(EXPANDED_PILL.timerX), width: EXPANDED_PILL.timerWidth, opacity: controlsShown }}
        >
          {seconds !== null ? <RecordingTimer seconds={seconds} /> : <span className="tabular-nums">0:00</span>}
        </div>
      )}

      {!collapsed && (
        <div className="no-drag absolute top-3 h-6 w-6" style={{ left: fromRight(EXPANDED_PILL.reviewX), opacity: controlsShown }}>
          <TooltipSlot>
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full bg-overlay-review-button text-text-icon-4 transition-[opacity,background-color] duration-150 hover:bg-secondary-2 disabled:cursor-default disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5"
              style={{ backgroundColor: fadeBetween('--color-overlay-review-button', '--color-secondary-2', tween(control('pill.review'), 150, tailwindEase)), opacity: mix(1, 0.4, disabled) }}
              {...name('pill.review', 'pointingHand')}
            >
              <IconSquareFilled size={12} />
            </span>
          </TooltipSlot>
        </div>
      )}

      {!collapsed && (
        <div className="no-drag absolute top-3 h-6 w-6" style={{ left: fromRight(EXPANDED_PILL.insertX), opacity: controlsShown }}>
          <TooltipSlot tooltip={tooltip?.target === 'pill.insert' ? tooltip : undefined}>
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-1 text-text-icon-1 transition-[opacity,transform,background-color] duration-150 hover:bg-primary-2 disabled:cursor-default disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5"
              style={{ backgroundColor: fadeBetween('--color-primary-1', '--color-primary-2', tween(control('pill.insert'), 150, tailwindEase)), opacity: mix(1, 0.4, disabled) }}
              {...name('pill.insert', 'pointingHand')}
            >
              <IconCheck />
            </span>
          </TooltipSlot>
        </div>
      )}
    </section>
  );
}

import type { CSSProperties, ReactNode } from 'react';
import { OVERLAY_WINDOW } from './vendor/common/overlayGeometry.ts';

export type SaywaveOverlayProps = {
  /** The pill's center in world coordinates. The overlay window is centered on it, as in the app. */
  center: { x: number; y: number };
  /** Editorial transform or opacity a scene applies to the whole window. */
  style?: CSSProperties;
  children: ReactNode;
};

/**
 * The overlay window (TranscriptionWindowV2's `main.overlay-root`): 416 × 888,
 * centered on the pill, clipping whatever leaves it. Its `.sw` wrapper scopes the
 * product's Tailwind classes and colors, so nothing leaks into the page around
 * the demo. It is inert and ignores the visitor's pointer: hover and clicks come
 * from the timeline.
 */
export function SaywaveOverlay({ center, style, children }: SaywaveOverlayProps) {
  return (
    <div
      className="sw"
      data-layer="1"
      inert
      style={{
        position: 'absolute',
        left: center.x - OVERLAY_WINDOW.width / 2,
        top: center.y - OVERLAY_WINDOW.height / 2,
        width: OVERLAY_WINDOW.width,
        height: OVERLAY_WINDOW.height,
        ...style,
      }}
    >
      <div className="overlay-root relative h-full w-full overflow-hidden bg-transparent">{children}</div>
    </div>
  );
}

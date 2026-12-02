import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { ThemeName, VisualizerPaletteId } from '../vendor/renderer/components/functional/visualizer/visualizerCore.ts';
import type { LoaderVisualizer, VisualizerSource } from './sources.ts';

/**
 * Backing pixels per CSS pixel. A 2× screen with the camera at 150% needs 3; the
 * canvas never resizes with the camera, so it keeps that headroom at every zoom.
 */
function backingScale() {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return Math.min(4, Math.max(2, Math.ceil(dpr * 1.5)));
}

type CanvasProps = {
  source: VisualizerSource;
  /** Scene time. The canvas shows the source's frame at this moment. */
  t: number;
  paletteId: VisualizerPaletteId;
  theme: ThemeName;
  className?: string;
  style?: CSSProperties;
};

/**
 * Saywave's VisualizerCanvas, drawn from time instead of its own animation loop.
 * Every render paints the source's frame for `t`; nothing animates between renders.
 */
export function VisualizerCanvas({ source, t, paletteId, theme, className, style }: CanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  // The offscreen layer the product allocates only for the compact/tape crossfade.
  const layer = useRef<HTMLCanvasElement | null>(null);
  // What the canvas holds now, so a render that would draw the same frame skips it.
  const painted = useRef<{ source: VisualizerSource; key: string } | null>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const scale = backingScale();
    const key = `${source.revision(t)}|${paletteId}|${theme}|${scale}`;
    if (painted.current?.source === source && painted.current.key === key) return;
    painted.current = { source, key };
    const width = Math.round(source.width * scale);
    const height = Math.round(source.height * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    source.paint(
      {
        ctx,
        paletteId,
        theme,
        layer: () => {
          layer.current ??= document.createElement('canvas');
          const tape = layer.current;
          if (tape.width !== width || tape.height !== height) {
            tape.width = width;
            tape.height = height;
          }
          const tapeCtx = tape.getContext('2d');
          tapeCtx?.setTransform(scale, 0, 0, scale, 0, 0);
          return tapeCtx;
        },
      },
      t,
    );
  });
  return <canvas ref={ref} className={className} style={style} />;
}

/**
 * Saywave's ProcessingLoader. With a handoff it opens fully entered, so its
 * wrapper keeps the product's classes in their entered state.
 */
export function ProcessingLoader({ source, t, paletteId, theme, className, style }: Omit<CanvasProps, 'source'> & { source: LoaderVisualizer }) {
  return (
    <div className={`flex items-center justify-center transition-[opacity,transform] duration-300 ease-out scale-100 opacity-100 ${className ?? ''}`} style={style}>
      <VisualizerCanvas source={source} t={t} paletteId={paletteId} theme={theme} className="h-full w-full" />
    </div>
  );
}

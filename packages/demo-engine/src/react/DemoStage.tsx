import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { cameraAt, type View } from '../core/camera.ts';
import { hoverAmount, hoverSpans, type HoverSpan } from '../core/checks.ts';
import { buildCursorPath, cursorPosition, hoveredAt, probeTimes, shapeUnder, snapshotAt, type CursorPath, type Layout, type TargetBox } from '../core/cursor.ts';
import type { Point, Size } from '../core/math.ts';
import { macCursors } from '../cursors/mac.ts';
import { DemoContext, type DemoContextValue, type SceneDefinition, type Theme } from './scene.ts';

export type StageFrame = {
  time: number;
  stage: Size;
  view: View;
  shot: string;
  layout: Layout | null;
  path: CursorPath | null;
  cursor: Point | null;
  shape: string;
  hovered: string[];
};

type Props = {
  scene: SceneDefinition;
  time: number;
  theme?: Theme;
  hideCursor?: boolean;
  className?: string;
  style?: CSSProperties;
  /**
   * Measure targets in the browser even when the scene has a saved layout. The
   * studio does this so edits show at once and a stale saved layout gets flagged.
   */
  measure?: boolean;
  /** Authoring overlays drawn in card pixels above the scene. */
  overlay?: (frame: StageFrame) => ReactNode;
  /** Called with the targets the cursor uses, saved or measured, e.g. to verify clicks in the studio. */
  onMeasure?: (layout: Layout, path: CursorPath) => void;
};

const NONE: string[] = [];

/**
 * Renders a scene at one moment. Time is controlled by the caller, so the same
 * stage serves the visitor player, the studio scrubber and still frames.
 *
 * The cursor aims at targets measured in the real layout. A scene normally ships
 * that measurement as `layout`; without it, or with `measure`, the stage measures
 * in the browser after mount.
 */
export function DemoStage({ scene, time, theme = 'light', hideCursor = false, measure = false, className, style, overlay, onMeasure }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useElementSize(root, scene.size);
  const live = measure || !scene.layout?.length;
  // Keep the scene with its measurement, so a new scene never borrows the last one's targets.
  const [measured, setMeasured] = useState<{ scene: SceneDefinition; layout: Layout } | null>(null);
  const layout = live ? (measured?.scene === scene ? measured.layout : null) : (scene.layout ?? null);
  const probe = useProbeRequests(live, scene);

  const path = useMemo(() => (layout ? buildCursorPath(scene.script, layout, scene.cursorStart) : null), [layout, scene]);
  useEffect(() => {
    if (layout && path) onMeasure?.(layout, path);
    // Report each measurement once; onMeasure identity may change every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, path]);
  // Every target's hover spans, so hover the product fades can rise and fall over time.
  // They're worked out on the scene's first hoverAmount, not on mount: walking the
  // whole script at 60 fps is real work, and most scenes never ask.
  const spansOf = useMemo(() => {
    let byTarget: Map<string, HoverSpan[]> | null = null;
    return (name: string): HoverSpan[] => {
      if (!byTarget) {
        byTarget = new Map();
        if (layout && path) for (const span of hoverSpans(scene.script, layout, path, 60, false)) byTarget.set(span.target, [...(byTarget.get(span.target) ?? []), span]);
      }
      return byTarget.get(name) ?? [];
    };
  }, [layout, path, scene]);
  const cursor = path ? cursorPosition(path, time) : null;
  const hovered = layout && path ? hoveredAt(layout, path, time) : NONE;
  const shape = layout && cursor ? shapeUnder(layout, cursor, time) : 'arrow';

  const shots = typeof scene.shots === 'function' ? scene.shots(stage) : scene.shots;
  const camera = cameraAt(scene.script, shots, stage, time, scene.initialShot);
  // Whole device pixels at rest keep 100% text as sharp as the real UI.
  const view = camera.moving ? camera.view : snap(camera.view);

  const context = contextAt(scene, time, theme, layout, path, cursor, hovered, spansOf);

  const cursors = scene.cursors ?? macCursors;
  const image = cursors[shape] ?? cursors.arrow;
  const cursorScale = (scene.cursorSize ?? 1.4) * Math.pow(view.scale, scene.cursorZoomFollow ?? 0.5);
  const cursorOpacity = scene.cursorOpacity ? Math.min(1, Math.max(0, scene.cursorOpacity(time))) : 1;

  return (
    <div
      ref={root}
      className={['demo-stage', scene.className, className].filter(Boolean).join(' ')}
      data-theme={theme}
      role="img"
      aria-label={scene.description}
      style={{
        position: 'relative',
        overflow: 'hidden',
        isolation: 'isolate',
        aspectRatio: `${scene.size.width} / ${scene.size.height}`,
        '--demo-scale': view.scale,
        '--demo-unscale': 1 / view.scale,
        '--demo-card-scale': Math.min(1, stage.width / scene.size.width),
        ...style,
      } as CSSProperties}
    >
      <div
        className="demo-camera"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: scene.world.width,
          height: scene.world.height,
          transformOrigin: '0 0',
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          willChange: camera.moving ? 'transform' : undefined,
        }}
      >
        <DemoContext.Provider value={context}>
          <scene.World />
        </DemoContext.Provider>
      </div>
      {scene.Overlay && (
        <div className="demo-overlay" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
          <DemoContext.Provider value={context}>
            <scene.Overlay />
          </DemoContext.Provider>
        </div>
      )}
      {!hideCursor && !scene.hideCursor && cursorOpacity > 0 && cursor && image && (
        <img
          className="demo-cursor"
          src={image.src}
          alt=""
          draggable={false}
          width={image.width * cursorScale}
          height={image.height * cursorScale}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            maxWidth: 'none',
            pointerEvents: 'none',
            zIndex: 2,
            opacity: cursorOpacity < 1 ? cursorOpacity : undefined,
            transform: `translate(${view.x + cursor.x * view.scale - image.hotspot.x * cursorScale}px, ${view.y + cursor.y * view.scale - image.hotspot.y * cursorScale}px)`,
          }}
        />
      )}
      {overlay?.({ time, stage, view, shot: camera.shot, layout, path, cursor, shape, hovered })}
      {probe.pending && <Probe key={probe.key} scene={scene} onMeasure={next => { setMeasured({ scene, layout: next }); probe.done(); }} />}
    </div>
  );
}

/** What the World reads from useDemo() at `time`: DemoStage's and a still's alike. */
function contextAt(
  scene: SceneDefinition,
  time: number,
  theme: Theme,
  layout: Layout | null,
  path: CursorPath | null,
  cursor: Point | null,
  hovered: string[],
  spansOf: (name: string) => HoverSpan[],
): DemoContextValue {
  return {
    t: time,
    script: scene.script,
    probing: false,
    theme,
    cursor,
    cursorAt: at => (path ? cursorPosition(path, at) : null),
    hovered: name => hovered.includes(name),
    rectOf: name => (layout?.length ? (snapshotAt(layout, time).targets[name]?.rect ?? null) : null),
    hoverAmount: (name, fadeIn = 0.12, fadeOut = fadeIn) => hoverAmount(spansOf(name), time, fadeIn, fadeOut),
    pressed: name => scene.script.pressed(name, time),
  };
}

/**
 * The context DemoStage would give the World at `time`, for a frame drawn once
 * without a browser, such as a still prerendered into a page. It follows the
 * scene's saved layout, so hover and pressed states match the live stage; a
 * scene that measures in the browser has no cursor here.
 */
export function stillContext(scene: SceneDefinition, time: number, theme: Theme): DemoContextValue {
  const layout = scene.layout?.length ? scene.layout : null;
  const path = layout ? buildCursorPath(scene.script, layout, scene.cursorStart) : null;
  const cursor = path ? cursorPosition(path, time) : null;
  const hovered = layout && path ? hoveredAt(layout, path, time) : NONE;
  const spans = new Map<string, HoverSpan[]>();
  if (layout && path) for (const span of hoverSpans(scene.script, layout, path, 60, false)) spans.set(span.target, [...(spans.get(span.target) ?? []), span]);
  return contextAt(scene, time, theme, layout, path, cursor, hovered, name => spans.get(name) ?? []);
}

function snap(view: View): View {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return { scale: view.scale, x: Math.round(view.x * dpr) / dpr, y: Math.round(view.y * dpr) / dpr };
}

function useElementSize(ref: RefObject<HTMLElement | null>, fallback: Size): Size {
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Layout size, never the transformed box: a page that scales an ancestor,
    // such as a card lifting on hover, mustn't change the camera's framing.
    const set = (width: number, height: number) => {
      if (width > 0 && height > 0) setSize(s => (s.width === width && s.height === height ? s : { width, height }));
    };
    set(element.offsetWidth, element.offsetHeight);
    const observer = new ResizeObserver(([entry]) => {
      const box = entry?.borderBoxSize[0];
      if (box) set(box.inlineSize, box.blockSize);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/**
 * While measuring live: measure after mount, again whenever web fonts finish
 * loading, and again for each new scene. Never during server rendering, so
 * prerendered HTML carries no hidden copies.
 */
function useProbeRequests(active: boolean, scene: SceneDefinition) {
  const [state, setState] = useState({ key: 0, pending: false });
  useEffect(() => {
    if (!active) return;
    let alive = true;
    const request = () => alive && setState(s => ({ key: s.key + 1, pending: true }));
    const fonts = document.fonts;
    // ready resolves at once when no font is loading, so this covers mount too.
    fonts.ready.then(request);
    fonts.addEventListener('loadingdone', request);
    return () => {
      alive = false;
      fonts.removeEventListener('loadingdone', request);
    };
  }, [active, scene]);
  return { ...state, done: () => setState(s => ({ ...s, pending: false })) };
}

/**
 * Renders hidden copies of the world at each moment the cursor depends on and
 * records where every [data-target] sits. Cursor paths then land on real
 * layout instead of hand-typed coordinates, and scrubbing stays deterministic.
 */
function Probe({ scene, onMeasure }: { scene: SceneDefinition; onMeasure: (layout: Layout) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const times = useMemo(() => probeTimes(scene.script), [scene.script]);
  useLayoutEffect(() => {
    const worlds = container.current ? [...container.current.children] as HTMLElement[] : [];
    onMeasure(worlds.map((world, i) => {
      const origin = world.getBoundingClientRect();
      const k = origin.width / scene.world.width || 1;
      const targets: Record<string, TargetBox> = {};
      world.querySelectorAll<HTMLElement>('[data-target]').forEach(element => {
        const r = element.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        targets[element.dataset.target ?? ''] = {
          rect: { x: (r.left - origin.left) / k, y: (r.top - origin.top) / k, width: r.width / k, height: r.height / k },
          cursor: element.dataset.cursor || undefined,
          layer: Number(element.closest<HTMLElement>('[data-layer]')?.dataset.layer ?? 0),
          modal: element.hasAttribute('data-modal') || undefined,
        };
      });
      return { t: times[i] ?? 0, targets };
    }));
    // Measure once per mount; the key changes to re-measure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={container} className="demo-probe" aria-hidden="true" inert style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', visibility: 'hidden', pointerEvents: 'none' }}>
      {times.map(t => (
        <div key={t} style={{ position: 'absolute', left: 0, top: 0, width: scene.world.width, height: scene.world.height }}>
          <DemoContext.Provider value={{ t, script: scene.script, probing: true, theme: 'light', cursor: null, cursorAt: () => null, hovered: () => false, rectOf: () => null, hoverAmount: () => 0, pressed: () => false }}>
            <scene.World />
          </DemoContext.Provider>
        </div>
      ))}
    </div>
  );
}

import { createContext, useContext, type ComponentType } from 'react';
import type { Shots } from '../core/camera.ts';
import type { CursorSet, CursorStart, Layout } from '../core/cursor.ts';
import type { Point, Rect, Size } from '../core/math.ts';
import type { Script } from '../core/timeline.ts';

export type Theme = 'light' | 'dark';

/** A corner of the card. */
export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type SceneDefinition = {
  id: string;
  title: string;
  /** Screen-reader summary of what the demonstration shows. */
  description: string;
  /** Card size the scene is designed for, e.g. 896 x 672. Other sizes reframe via shots. */
  size: Size;
  /** World canvas size in real UI pixels. */
  world: Size;
  script: Script;
  /** Named camera shots. A function can swap compositions for small cards. */
  shots: Shots | ((stage: Size) => Shots);
  initialShot: string;
  cursorStart: CursorStart;
  /**
   * Where every target sits at each moment the cursor depends on, measured in the
   * studio and saved as the scene's src/layout.ts. Without it the stage renders
   * hidden copies of the world to measure in the visitor's browser.
   */
  layout?: Layout;
  cursors?: CursorSet;
  /**
   * No pointer on screen, for a motion piece nobody drives. The cursor still
   * starts at cursorStart, so a scene can turn this off and add moves later.
   */
  hideCursor?: boolean;
  /** Cursor size at 100% zoom, relative to the real OS cursor. Default 1.4. */
  cursorSize?: number;
  /** 0 keeps the cursor's card size while zooming, 1 scales it with the world. Default 0.5. */
  cursorZoomFollow?: number;
  /**
   * Where a visitor's first play begins. Later loops start at 0. Point it at a
   * moment in the scene's return to its opening shot, so the first view starts
   * wide and the camera pushes in, instead of opening on the loop's close shot.
   */
  startTime?: number;
  /**
   * The cursor's opacity at scene time t, 0 to 1. Lets a scene keep the cursor
   * out of view until the hand reaches for the mouse, the way macOS hides it
   * while you talk or type. It still moves and hovers while hidden. Default 1.
   */
  cursorOpacity?: (t: number) => number;
  /**
   * The corner a player puts its play/pause pill in. Pick one the scene's
   * content stays clear of at every card size. Default 'bottom-right'.
   */
  controlsCorner?: Corner;
  /** Pose shown for reduced motion. */
  staticTime: number;
  /**
   * Stretches of scene time, in seconds, that make a good still. A home card's
   * hero that stops when the hover ends comes to rest inside one, never on an
   * empty or half-drawn frame. Without them it stops wherever it is.
   */
  restWindows?: readonly (readonly [number, number])[];
  /** Class on the stage root; scope scene CSS under it. */
  className: string;
  /** Renders the whole world at the current time. Must be a pure function of useDemo(). */
  World: ComponentType;
  /**
   * Editorial UI pinned to the card rather than the world, such as a shortcut
   * badge in a corner: drawn above the camera and below the cursor, in card
   * pixels, so it holds still while the camera moves. A pure function of
   * useDemo(), like World. `--demo-card-scale` on the stage is the card's width
   * over the design size, capped at 1, for sizing it on small cards.
   */
  Overlay?: ComponentType;
};

export type DemoContextValue = {
  t: number;
  script: Script;
  /** True while the engine renders offscreen copies to measure targets. Skip heavy, target-free UI. */
  probing: boolean;
  /**
   * The stage's theme. Colors follow it through CSS; use this only for what CSS
   * can't switch, such as a screenshot captured in each theme, so a visitor
   * downloads one set.
   */
  theme: Theme;
  /**
   * The cursor's world position, for UI that follows it: drag images, marquee
   * selections. Null while probing and before targets are measured.
   */
  cursor: Point | null;
  /**
   * The cursor's world position at any time, for UI that reacts to where the
   * pointer has been, such as a chart tooltip that follows it. Null while probing.
   */
  cursorAt: (t: number) => Point | null;
  /** Cursor is over a [data-target] element. */
  hovered: (target: string) => boolean;
  /**
   * Where a target sits now, in world pixels, from the measured layout. For motion
   * between two elements whose size comes from their text, such as a tab
   * underline sliding to the next tab. Null while probing or before measuring.
   */
  rectOf: (target: string) => Rect | null;
  /**
   * How hovered a target is, 0..1, fading in and out over the given seconds
   * (default 0.12), for hover the product animates. 0 while probing.
   */
  hoverAmount: (target: string, fadeIn?: number, fadeOut?: number) => number;
  /** Mouse button held on a target. */
  pressed: (target: string) => boolean;
};

export const DemoContext = createContext<DemoContextValue | null>(null);

export function useDemo(): DemoContextValue {
  const value = useContext(DemoContext);
  if (!value) throw new Error('useDemo() must be used inside a DemoStage');
  return value;
}

/** Joins class names, skipping falsy ones: cx('button', hovered && 'is-hover'). */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ') || undefined;

/**
 * Props that make an element a cursor target. Add data-layer to containers that
 * float above others, and data-modal to an open menu that should take all hover.
 */
export const target = (name: string, cursor?: 'pointingHand' | 'iBeam' | 'arrow' | (string & {})) => ({
  'data-target': name,
  ...(cursor ? { 'data-cursor': cursor } : {}),
});

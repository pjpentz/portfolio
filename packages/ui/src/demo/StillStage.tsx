import type { CSSProperties } from 'react';
import { cameraAt, type Shot } from '@portfolio/demo-engine';
import { DemoContext, stillContext, type SceneDefinition, type Theme } from '@portfolio/demo-engine/react';

/** Where a demo opens: on a home card (HeroPlayback) or on a page with a player (DemoPlayback). */
export type StillPlace = 'card' | 'page';

/** The narrowest and widest card a demo appears in: a 320 px phone and a project page's hero. */
export const STILL_CARD_WIDTHS = { min: 240, max: 896 } as const;

/**
 * The moments a demo opens on before it plays, with motion and with reduced
 * motion, as its player there opens. A home card opens on the scene's
 * startTime, or its staticTime without one; a player plays from startTime, or
 * 0; reduced motion shows staticTime in both. A frozen scene only ever shows
 * staticTime.
 */
export function stillMoments(scene: SceneDefinition, place: StillPlace, frozen = false): { motion: number; reduced: number } {
  if (frozen) return { motion: scene.staticTime, reduced: scene.staticTime };
  return { motion: place === 'card' ? (scene.startTime ?? scene.staticTime) : (scene.startTime ?? 0), reduced: scene.staticTime };
}

/**
 * A scene's World at one moment as plain markup, for a page to prerender as a
 * demo's opening frame (DemoStill's `markup`). The real World and product
 * components draw it; demo-still.css places the camera with the shot's own
 * framing, so it lines up at every card size before any script runs, and sets
 * the scale the look's hairlines and shadows hold their size by.
 *
 * The stage carries data-still-theme instead of data-theme: the page's build
 * rewrites the scene's [data-theme] rules to follow the page's theme, so one
 * copy is right in light and dark from the first paint.
 *
 * Throws where stillShot does.
 */
export function StillStage({ scene, time, theme = 'light' }: { scene: SceneDefinition; time: number; theme?: Theme }) {
  const shot = stillShot(scene, time);
  const place = {
    '--still-rx': shot.rect.x,
    '--still-ry': shot.rect.y,
    '--still-rw': shot.rect.width,
    '--still-rh': shot.rect.height,
    '--still-cap': shot.scale ?? 1,
    '--still-pad': shot.pad ?? 0,
    '--still-ax': shot.align?.x ?? 0.5,
    '--still-ay': shot.align?.y ?? 0.5,
    '--still-dw': scene.size.width,
  } as CSSProperties;
  return (
    <div className={`demo-stage still-stage ${scene.className}`} data-still-theme="" style={place}>
      <div className="demo-camera still-camera" style={{ width: scene.world.width, height: scene.world.height }}>
        <DemoContext.Provider value={stillContext(scene, time, theme)}>
          <scene.World />
        </DemoContext.Provider>
      </div>
    </div>
  );
}

/**
 * The shot the camera rests on at `time`, which CSS can frame at any card size.
 * A scene that picks its shots by card size passes when the shot it rests on
 * is the same at every size from STILL_CARD_WIDTHS.min to .max. Throws for a
 * camera that's moving, a shot that changes with the card, or an overlay,
 * which a still doesn't include.
 */
export function stillShot(scene: SceneDefinition, time: number): Shot {
  if (scene.Overlay) throw new Error(`${scene.id} draws an overlay over the card, which a still doesn't include.`);
  const widths = typeof scene.shots === 'function' ? sampleWidths() : [scene.size.width];
  let rest: Shot | undefined;
  for (const width of widths) {
    const stage = { width, height: (width * scene.size.height) / scene.size.width };
    const shots = typeof scene.shots === 'function' ? scene.shots(stage) : scene.shots;
    const camera = cameraAt(scene.script, shots, stage, time, scene.initialShot);
    if (camera.moving) throw new Error(`${scene.id}'s camera is moving at ${time} s; a still needs it at rest.`);
    const shot = shots[camera.shot];
    if (!shot) throw new Error(`${scene.id} has no shot "${camera.shot}".`);
    if (rest && JSON.stringify(rest) !== JSON.stringify(shot)) throw new Error(`${scene.id}'s shot at ${time} s changes with the card's size, which a still can't follow.`);
    rest = shot;
  }
  if (!rest) throw new Error(`${scene.id} has no shot at ${time} s.`);
  return rest;
}

const sampleWidths = () => Array.from({ length: (STILL_CARD_WIDTHS.max - STILL_CARD_WIDTHS.min) / 2 + 1 }, (_, i) => STILL_CARD_WIDTHS.min + i * 2);

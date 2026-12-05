import { useEffect, useMemo, type CSSProperties } from 'react';
import { frameShot, type Rect, type Shot, type Size } from '@portfolio/demo-engine';
import { DemoStage, type SceneDefinition, type Theme } from '@portfolio/demo-engine/react';
import { STILL_CARD_WIDTHS, stillMoments, stillShot } from '@portfolio/ui';
import { scenes } from '../scenes.ts';

/**
 * ?view=still: one demo at one moment, for tools/demo-stills.ts, which turns it
 * into what a page shows under the demo until the scene's code arrives: a
 * hero's image, a canvas's picture, the text a font must cover.
 *
 *   ?view=still&scene=<id>&info=1[&frozen=1]   window.__still: when each place opens, and how to frame it
 *   ?view=still&scene=<id>&t=<s>&theme=&card=<px>
 *       the part of the world any card shows, drawn `k` times its size, with
 *       hairlines and shadows sized for a card `card` pixels wide
 *
 * The page renders the real stage with every shot swapped for one that fits that
 * part of the world at k, so the image is exactly what the camera would show,
 * at a resolution for 2x screens. body[data-ready] is set once fonts and images
 * have loaded.
 */

/**
 * The cards each still's hairlines and shadows are drawn for, since they hold
 * their on-screen size as the camera zooms: a phone's (a 390 px screen) for
 * screens under 768 px, and one between a home card (640) and a project hero
 * (896) for the rest. Pages pick by screen width (DemoStill).
 */
export const STILL_CARDS = { small: 358, large: 768 } as const;

export type StillFrame = {
  /** The shot the camera rests on at that moment. */
  shot: { rect: Rect; scale: number; pad: number; align: { x: number; y: number } };
  /** The part of the world any card from STILL_CARD_WIDTHS.min to .max shows. */
  crop: Rect;
  /** How many times its size the crop is drawn: twice the most a card ever enlarges it. */
  k: number;
};

export type StillInfo = {
  id: string;
  size: Size;
  /** When each place opens: a home card, a page's player, and reduced motion. */
  moments: { card: number; page: number; reduced: number };
  frames: Record<string, StillFrame>;
};

const params = new URLSearchParams(location.search);

export function StillView({ theme }: { theme: Theme }) {
  const entry = scenes.find(s => s.scene.id === params.get('scene'));
  if (!entry) return <p>No scene {params.get('scene')}.</p>;
  const info = stillInfo(entry.scene, params.get('frozen') === '1');
  if (params.get('info') === '1') return <Info info={info} />;
  const t = Number(params.get('t'));
  const frame = info.frames[t.toString()];
  if (!frame) return <p>No frame at {t}; ask ?info=1 for the moments.</p>;
  return <Capture scene={entry.scene} frame={frame} t={t} theme={theme} />;
}

function Info({ info }: { info: StillInfo }) {
  useEffect(() => {
    (window as unknown as { __still: StillInfo }).__still = info;
    document.body.dataset.ready = '';
  }, [info]);
  return <pre>{JSON.stringify(info, null, 2)}</pre>;
}

function Capture({ scene, frame, t, theme }: { scene: SceneDefinition; frame: StillFrame; t: number; theme: Theme }) {
  const { crop, k } = frame;
  // Every shot frames the crop at k, so the camera holds still wherever the script points it.
  const still = useMemo<SceneDefinition>(() => {
    const shot: Shot = { rect: crop, scale: k };
    const names = Object.keys(typeof scene.shots === 'function' ? scene.shots(scene.size) : scene.shots);
    return { ...scene, size: { width: crop.width, height: crop.height }, shots: Object.fromEntries(names.map(name => [name, shot])) };
  }, [scene, crop, k]);
  // Hairlines and shadows hold their on-screen size as the camera zooms: draw them for the card asked for.
  const card = Number(params.get('card')) || STILL_CARDS.small;
  const phone = frameShot(frame.shot, { width: card, height: card * (scene.size.height / scene.size.width) }).scale;
  useEffect(() => {
    let alive = true;
    void (async () => {
      await document.fonts.ready;
      const images = [...document.querySelectorAll('img')];
      await Promise.all(images.map(image => (image.complete ? undefined : new Promise(resolve => { image.onload = image.onerror = resolve; }))));
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      if (alive) document.body.dataset.ready = '';
    })();
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div className="still-capture" style={{ width: crop.width * k, height: crop.height * k }}>
      <DemoStage
        scene={still}
        time={t}
        theme={theme}
        hideCursor
        style={{ '--demo-scale': phone, '--demo-unscale': 1 / phone, '--demo-card-scale': Math.min(1, card / scene.size.width) } as CSSProperties}
      />
    </div>
  );
}

/** When each place opens, and for each of those moments the shot and the part of the world to draw. */
export function stillInfo(scene: SceneDefinition, frozen = false): StillInfo {
  const card = stillMoments(scene, 'card', frozen);
  const page = stillMoments(scene, 'page', frozen);
  const moments = { card: card.motion, page: page.motion, reduced: page.reduced };
  const frames: Record<string, StillFrame> = {};
  for (const t of new Set(Object.values(moments))) frames[t.toString()] = frameFor(scene, stillShot(scene, t));
  return { id: scene.id, size: scene.size, moments, frames };
}

function frameFor(scene: SceneDefinition, shot: Shot): StillFrame {
  const ratio = scene.size.height / scene.size.width;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  let most = 0;
  for (let width = STILL_CARD_WIDTHS.min; width <= STILL_CARD_WIDTHS.max; width += 2) {
    const stage = { width, height: width * ratio };
    const view = frameShot(shot, stage);
    left = Math.min(left, -view.x / view.scale);
    top = Math.min(top, -view.y / view.scale);
    right = Math.max(right, (stage.width - view.x) / view.scale);
    bottom = Math.max(bottom, (stage.height - view.y) / view.scale);
    most = Math.max(most, view.scale);
  }
  // Not clipped to the world: window shadows spill past its edge, and a card shows them.
  const x = Math.floor(left);
  const y = Math.floor(top);
  const crop = { x, y, width: Math.ceil(right) - x, height: Math.ceil(bottom) - y };
  return {
    shot: { rect: shot.rect, scale: shot.scale ?? 1, pad: shot.pad ?? 0, align: shot.align ?? { x: 0.5, y: 0.5 } },
    crop,
    k: Math.round(most * 2 * 100) / 100,
  };
}

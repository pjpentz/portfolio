import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './demo-still.css';

type Rect = { x: number; y: number; width: number; height: number };

/** One drawn moment of a hero: the camera's shot then, and the part of the world the image holds. */
export type DemoStillFrame = {
  shot: { rect: Rect; scale: number; pad: number; align: { x: number; y: number } };
  crop: Rect;
};

/** What tools/demo-stills.ts records for a hero: when each place opens, and each moment's frame and files. */
export type DemoStillData = {
  moments: { card: string; page: string; reduced: string };
  frames: Record<string, DemoStillFrame & { files: Record<'light' | 'dark', Record<'small' | 'large', string>> }>;
};

/**
 * One moment's image in each theme, as URLs, with its frame. Each has hairlines
 * and shadows drawn for a phone's card (`small`, screens under 768 px) and a
 * larger one, since those hold their on-screen size while the camera zooms.
 */
export type DemoStillImage = DemoStillFrame & Record<'light' | 'dark', Record<'small' | 'large', string>>;

/** The still a hero shows while its scene loads: with motion, and with reduced motion. */
export type DemoStillProps = {
  motion: DemoStillImage;
  reduced: DemoStillImage;
  /** The hero a visitor sees first: fetched at once, ahead of the page's code. The rest wait until they near the screen. */
  priority?: boolean;
};

/**
 * A demo's opening frame as an image, under the stage, so a slow connection
 * shows the work at once instead of an empty card. The live demo fades in over
 * it on the same frame and covers it; while the scene's code can't load, it
 * stays. An image that fails is asked for again when the connection returns,
 * or a few seconds later.
 *
 * It's placed in CSS with the camera's own framing (frameShot in the demo
 * engine), so it lines up at every card size before any script runs: the
 * shot's scale is the smallest of its preferred zoom and what fits the card,
 * and the rect sits at its alignment inside the padding.
 *
 * The browser picks one file from the system's theme and motion settings, so
 * only that one loads. A page opens in the system's theme (display settings
 * don't persist across visits), so it matches; the stylesheet hides the still
 * once a visitor picks the other theme.
 *
 * Only the priority still is in the prerendered page. The others join once the
 * page's code runs, so on a slow connection their bytes don't compete with it;
 * their scenes load later anyway.
 */
export function DemoStill({ motion, reduced, priority = false }: DemoStillProps) {
  if (!samePlace(motion, reduced)) throw new Error('A still and its reduced-motion still must share one frame.');
  const [shown, setShown] = useState(priority);
  useEffect(() => setShown(true), []);
  const [attempt, setAttempt] = useState(0);
  const [broken, setBroken] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  // The priority still is in the prerendered page, so it can fail before React
  // is listening: a request that already ended without a picture counts too.
  useEffect(() => {
    const img = image.current;
    if (img?.complete && img.naturalWidth === 0) setBroken(true);
  }, [shown, attempt]);
  useEffect(() => {
    if (!broken) return;
    const again = () => {
      setBroken(false);
      setAttempt(count => count + 1);
    };
    const timer = setTimeout(again, RETRY_MS);
    window.addEventListener('online', again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', again);
    };
  }, [broken]);
  if (!shown) return null;
  return (
    <div className="demo-still" aria-hidden="true">
      {/* A new picture each attempt, so the browser asks for its file again. */}
      <picture key={attempt}>
        {SOURCES.map(({ media, image, theme, card }) => (
          <source key={media} media={media} srcSet={(image === 'reduced' ? reduced : motion)[theme][card]} />
        ))}
        <img
          ref={image}
          src={motion.light.large}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setBroken(true)}
          style={placement(motion)}
        />
      </picture>
    </div>
  );
}

/** How long a still that failed to load waits before asking again, unless the connection returns first. */
const RETRY_MS = 8000;

const SMALL = '(max-width: 767px)';
const DARK = '(prefers-color-scheme: dark)';
const REDUCED = '(prefers-reduced-motion: reduce)';
/** Every combination, most specific first; the <img> is light, motion and large. */
const SOURCES = [
  { media: `${SMALL} and ${DARK} and ${REDUCED}`, image: 'reduced', theme: 'dark', card: 'small' },
  { media: `${SMALL} and ${REDUCED}`, image: 'reduced', theme: 'light', card: 'small' },
  { media: `${SMALL} and ${DARK}`, image: 'motion', theme: 'dark', card: 'small' },
  { media: SMALL, image: 'motion', theme: 'light', card: 'small' },
  { media: `${DARK} and ${REDUCED}`, image: 'reduced', theme: 'dark', card: 'large' },
  { media: REDUCED, image: 'reduced', theme: 'light', card: 'large' },
  { media: DARK, image: 'motion', theme: 'dark', card: 'large' },
] as const;

const samePlace = (a: DemoStillFrame, b: DemoStillFrame) => JSON.stringify([a.shot, a.crop]) === JSON.stringify([b.shot, b.crop]);

function placement({ shot, crop }: DemoStillFrame): CSSProperties {
  return {
    '--still-rx': shot.rect.x,
    '--still-ry': shot.rect.y,
    '--still-rw': shot.rect.width,
    '--still-rh': shot.rect.height,
    '--still-cap': shot.scale,
    '--still-pad': shot.pad,
    '--still-ax': shot.align.x,
    '--still-ay': shot.align.y,
    '--still-cx': crop.x,
    '--still-cy': crop.y,
    '--still-cw': crop.width,
    '--still-ch': crop.height,
  } as CSSProperties;
}

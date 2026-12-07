import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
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

/** A hero's still as an image: with motion and with reduced motion, and how soon it loads. */
export type DemoStillImageSet = {
  motion: DemoStillImage;
  reduced: DemoStillImage;
  /** The hero a visitor sees first: fetched at once at high priority, ahead of the page's code. */
  priority?: boolean;
  /** Included in the prerendered HTML with loading="eager" at low priority, so the card's still arrives without waiting for hydration or scroll. */
  eager?: boolean;
};

/** What a demo shows while its scene loads: its opening frame as markup, as an image, or both. */
export type DemoStillProps = {
  /** The frame as an image, for heroes: shown wherever the page didn't ship the frame as markup. */
  image?: DemoStillImageSet;
  /**
   * The frame as markup (StillStage), in the prerendered page. `html` is there
   * only while the page is prerendered; the browser keeps what the page
   * shipped and never downloads the scene for it. A demo that mounts later,
   * after a page change, shows `image`, or nothing.
   */
  markup?: { html?: string };
  /** Called once the still is drawn, so any loading state underneath can stop. `followsTheme` is true for markup, which is right in either theme. */
  onLoad?: (still: { followsTheme: boolean }) => void;
  /** True once the live scene is already drawn, so a lazy still that hasn't started yet is skipped. */
  skip?: boolean;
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
 * `priority` and `eager` stills ship in the prerendered HTML (`priority` at
 * high priority, `eager` at low priority). Lazy stills wait until they come
 * near the viewport so off-screen media doesn't compete with the first screen.
 *
 * With `markup`, the prerendered page carries the frame itself, drawn by the
 * scene's own World (StillStage), and no image downloads.
 */
export function DemoStill({ markup, image, onLoad, skip }: DemoStillProps) {
  // True while the page is prerendered and while it hydrates, then false; kept
  // from the first render, so a still knows whether it came with the page.
  const prerendered = useSyncExternalStore(noSubscribe, () => false, () => true);
  const [withPage] = useState(prerendered);
  if (markup && withPage) return <StillMarkup html={markup.html} onLoad={onLoad} />;
  return image ? <StillImage {...image} preload={Boolean(image.priority && withPage)} onLoad={onLoad} skip={skip} /> : null;
}

const noSubscribe = () => () => {};

/** Hydration leaves the prerendered markup alone: this object never changes, so React never writes it. */
const KEEP: { __html: string } = { __html: '' };

/**
 * A still prerendered as markup; the page's one block of still styles
 * (apps/site/app/still-markup) dresses it. The server writes it; in the browser
 * React takes over the element as it stands, with no children of its own to
 * compare or replace. Inert and hidden from assistive tech, like the image.
 * The page may have shipped it empty, or with the image instead, where the
 * build couldn't draw the frame; it counts as drawn only with something in it.
 */
function StillMarkup({ html, onLoad }: { html?: string; onLoad?: DemoStillProps['onLoad'] }) {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = holder.current;
    if (frame?.querySelector('.still-stage')) onLoad?.({ followsTheme: true });
    else if (frame?.querySelector('img')) onLoad?.({ followsTheme: false });
  }, [onLoad]);
  return <div ref={holder} className="still-markup" aria-hidden="true" inert suppressHydrationWarning dangerouslySetInnerHTML={html === undefined ? KEEP : { __html: html }} />;
}

function StillImage({ motion, reduced, priority = false, eager = false, preload = false, onLoad, skip = false }: DemoStillImageSet & Pick<DemoStillProps, 'onLoad' | 'skip'> & { preload?: boolean }) {
  if (!samePlace(motion, reduced)) throw new Error('A still and its reduced-motion still must share one frame.');
  const immediate = priority || eager;
  const holder = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(immediate);
  // Lazy stills wait until they come close to the viewport so Chrome's large
  // slow-3G loading="lazy" margin doesn't download off-screen stills early.
  // If the live scene already loaded in the background first, skip the still.
  useEffect(() => {
    if (shown || skip) return;
    const el = holder.current;
    if (!el) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setShown(true);
        observer.disconnect();
      }
    }, { rootMargin: '25% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown, skip]);
  const [attempt, setAttempt] = useState(0);
  const [broken, setBroken] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  // Prerendered stills can settle before React is listening: check both
  // failure and already-loaded success on mount.
  useEffect(() => {
    const img = image.current;
    if (!img?.complete) return;
    if (img.naturalWidth === 0) setBroken(true);
    else onLoad?.({ followsTheme: false });
  }, [shown, attempt, onLoad]);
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
  const sources = stillSources({ motion, reduced });
  return (
    <div ref={holder} className="demo-still" aria-hidden="true">
      {preload && sources.map(({ media, src }) => (
        <link key={media} rel="preload" as="image" href={src} media={media} fetchPriority="high" />
      ))}
      {shown && (
        /* A new picture each attempt, so the browser asks for its file again. */
        <picture key={attempt}>
          {sources.map(({ media, src }) => (
            <source key={media} media={media} srcSet={src} />
          ))}
          <img
            ref={image}
            src={motion.light.large}
            alt=""
            loading={immediate ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'low'}
            decoding="async"
            onLoad={() => onLoad?.({ followsTheme: false })}
            onError={() => setBroken(true)}
            style={placement(motion)}
          />
        </picture>
      )}
    </div>
  );
}

/** How long a still that failed to load waits before asking again, unless the connection returns first. */
const RETRY_MS = 8000;

const CARDS = { small: '(width < 768px)', large: '(width >= 768px)' } as const;
const THEMES = { dark: '(prefers-color-scheme: dark)', light: '(prefers-color-scheme: light)' } as const;
const MOTION = { reduced: '(prefers-reduced-motion: reduce)', motion: '(prefers-reduced-motion: no-preference)' } as const;

/**
 * A still's files, each with the media query that picks it. The queries never
 * overlap, so exactly one file downloads. Where the reduced-motion file is the
 * motion one, it's listed once. The <img> under them is light, motion and large.
 */
function stillSources({ motion, reduced }: Pick<DemoStillImageSet, 'motion' | 'reduced'>): { media: string; src: string }[] {
  return (['small', 'large'] as const).flatMap(card =>
    (['dark', 'light'] as const).flatMap(theme => {
      const media = `${CARDS[card]} and ${THEMES[theme]}`;
      const [still, calm] = [motion[theme][card], reduced[theme][card]];
      return still === calm
        ? [{ media, src: still }]
        : [{ media: `${media} and ${MOTION.reduced}`, src: calm }, { media: `${media} and ${MOTION.motion}`, src: still }];
    }),
  );
}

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

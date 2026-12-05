import { useLayoutEffect, useState, type RefObject } from 'react';

/** The longest a demo waits for its images and fonts before it shows anyway. */
const MOST_MS = 4000;
/**
 * The same over a still, which shows the frame meanwhile, so a slow connection
 * keeps the still rather than fading in a scene whose screenshots are missing.
 */
const MOST_OVER_STILL_MS = 15000;

/**
 * Whether a freshly mounted demo has everything it draws: the images inside it
 * decoded and its fonts loaded. Until then the demo stays hidden and holds its
 * first frame, so a slow connection keeps showing the hero's still (or the
 * empty frame) instead of a half-drawn scene, and the demo then fades in on
 * the frame the still shows. A demo whose files are already loaded, such as a
 * hero carried over from its home card, is ready before its first paint.
 */
export function useStageReady(host: RefObject<HTMLElement | null>, overStill = false): boolean {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const element = host.current;
    if (!element) return;
    // Skip hidden preload images (e.g. future-frame screenshots) so they don't block the opening frame.
    const images = [...element.querySelectorAll('img')].filter(image => !image.closest('[hidden]'));
    const fontsLoaded = typeof document === 'undefined' || !document.fonts || document.fonts.status === 'loaded';
    if (fontsLoaded && images.every(image => image.complete)) {
      setReady(true);
      return;
    }
    let alive = true;
    const done = () => {
      if (alive) setReady(true);
    };
    const timer = setTimeout(done, overStill ? MOST_OVER_STILL_MS : MOST_MS);
    void Promise.all([
      ...images.map(image => image.decode().catch(() => undefined)),
      document.fonts?.ready,
    ]).then(done);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [host, overStill]);
  return ready;
}

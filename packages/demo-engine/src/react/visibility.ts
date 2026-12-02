import { useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { nextVisible, visibleShare } from '../core/visibility.ts';

/**
 * Whether an element is mostly on screen, by the highlights' rule: on at 65%
 * of what the window can show, off at 25%, so it never flickers at one edge.
 * A player can set it too, as an explicit Play does.
 */
export function useInView(ref: RefObject<Element | null>, { enabled = true, initial = false }: { enabled?: boolean; initial?: boolean } = {}): [boolean, Dispatch<SetStateAction<boolean>>] {
  const [visible, setVisible] = useState(initial);
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        // rootBounds is null only inside cross-origin frames; fall back to the plain ratio there.
        const share = entry.rootBounds ? visibleShare(entry.boundingClientRect, entry.intersectionRect, entry.rootBounds) : entry.intersectionRatio;
        setVisible(current => nextVisible(current, share));
      },
      // Fine steps: a stage taller than the window never reaches the plain-ratio thresholds.
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, ref]);
  return [visible, setVisible];
}

/** Whether the page's tab is showing. */
export function useTabVisible(): boolean {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const update = () => setShown(!document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return shown;
}

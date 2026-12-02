import { useCallback, useSyncExternalStore } from 'react';

/** Whether a media query matches. False while prerendering, then live in the browser. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const list = matchMedia(query);
    list.addEventListener('change', notify);
    return () => list.removeEventListener('change', notify);
  }, [query]);
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
}

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');
/** Hover-capable pointer. Touch screens get each effect's touch version instead. */
export const useCanHover = () => useMediaQuery('(hover: hover) and (pointer: fine)');

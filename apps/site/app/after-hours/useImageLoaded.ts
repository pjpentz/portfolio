import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tracks whether a single <img> has settled, loaded or broken, including images
 * that settled before React hydrated, whose events have already fired. Keeps the
 * card's quiet breathing loader on until then, so a broken file never pulses
 * forever.
 */
export function useImageLoaded(src: string) {
  const ref = useRef<HTMLImageElement>(null);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const img = ref.current;
    setSettled(img?.complete ?? false);
  }, [src]);
  const onSettled = useCallback(() => setSettled(true), []);
  return { ref, loading: !settled, onLoad: onSettled, onError: onSettled };
}

/**
 * Tracks a fixed list of images inside one card (Archive screen sets and
 * galleries). Each image clears its own outline/shadow mask as it settles, and
 * the parent card stops breathing once every image in the card has settled.
 * Settled means loaded or broken, as above.
 */
export function useImagesLoaded(keys: readonly string[]) {
  const refs = useRef(new Map<string, HTMLImageElement>());
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const signature = keys.join('\0');

  useEffect(() => {
    const ready = new Set<string>();
    for (const key of signature ? signature.split('\0') : []) {
      const img = refs.current.get(key);
      if (img?.complete) ready.add(key);
    }
    setSettled(ready);
  }, [signature]);

  const bind = useCallback((key: string) => (el: HTMLImageElement | null) => {
    if (el) refs.current.set(key, el);
    else refs.current.delete(key);
  }, []);

  const markSettled = useCallback((key: string) => {
    setSettled(prev => (prev.has(key) ? prev : new Set(prev).add(key)));
  }, []);

  return {
    bind,
    isLoading: (key: string) => !settled.has(key),
    anyLoading: settled.size < keys.length,
    markSettled,
  };
}

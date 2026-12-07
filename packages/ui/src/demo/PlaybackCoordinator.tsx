import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { mayPlay, moveToFront, setWanting, type PlaybackQueue } from './playbackQueue.ts';

type Coordinator = {
  /** A demo says whether it wants to play: on screen and not paused by the visitor. */
  want: (id: string, wants: boolean) => void;
  /** The visitor pressed Play on this demo: it goes to the front of the queue. */
  prioritize: (id: string) => void;
  /** Whether a demo may play: it wants to, and it's within the limit. */
  allowed: (id: string) => boolean;
};

const everyone: Coordinator = { want: () => {}, prioritize: () => {}, allowed: () => true };
const PlaybackContext = createContext<Coordinator>(everyone);

/**
 * Owns every demo on a page. At most `limit` play at once, first come first
 * served. A visitor's Play moves that demo to the front, so it takes a place
 * inside the limit instead of going past it. The rest hold until one stops.
 */
export function PlaybackCoordinator({ children, limit = 2 }: { children: ReactNode; limit?: number }) {
  const [queue, setQueue] = useState<PlaybackQueue>([]);
  const want = useCallback((id: string, wants: boolean) => setQueue(current => setWanting(current, id, wants)), []);
  const prioritize = useCallback((id: string) => setQueue(current => moveToFront(current, id)), []);
  const value = useMemo<Coordinator>(() => ({
    want,
    prioritize,
    allowed: id => mayPlay(queue, id, limit),
  }), [queue, limit, want, prioritize]);
  return <PlaybackContext.Provider value={value}>{children}</PlaybackContext.Provider>;
}

/** Outside a coordinator every demo may play. */
export const usePlaybackCoordinator = () => useContext(PlaybackContext);

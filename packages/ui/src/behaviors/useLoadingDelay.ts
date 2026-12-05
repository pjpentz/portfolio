import { motionTokens } from '@portfolio/tokens';
import { useEffect, useState } from 'react';

const LOADING_DELAY_MS = motionTokens.duration.loadingDelay.value;

/**
 * True once `loading` has lasted the loadingDelay token, and false the moment it
 * ends. Anything that shows loading waits on it, so a fast connection, which
 * finishes inside the delay, never sees a loading state.
 */
export function useLoadingDelay(loading: boolean): boolean {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    setWaited(false);
    if (!loading) return;
    const timer = setTimeout(() => setWaited(true), LOADING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [loading]);
  return loading && waited;
}

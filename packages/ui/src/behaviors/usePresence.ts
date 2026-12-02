import { useEffect, useState } from 'react';

/**
 * Whether something that opens and closes should be on the page: from the moment it
 * opens until `exit` milliseconds after it closes, so its closing motion can play.
 * Out of the page it's display: none, so nothing inside it can show through, as a
 * part that sets its own visibility would through a parent's visibility: hidden.
 */
export function usePresence(open: boolean, exit: number) {
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  useEffect(() => {
    if (open || !present) return;
    const timer = window.setTimeout(() => setPresent(false), exit);
    return () => window.clearTimeout(timer);
  }, [open, present, exit]);
  return present;
}

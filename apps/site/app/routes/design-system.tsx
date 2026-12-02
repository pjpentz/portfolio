import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { System } from '@portfolio/system-viewer';
import { figmaShared } from '@portfolio/content';
import { useDisplaySettings } from '@portfolio/ui';
import { pageMeta } from '../share.ts';
import type { MetaArgs } from 'react-router';

export function meta({ location }: MetaArgs) {
  return pageMeta({ title: 'Design system · Patrick Pentz', description: 'The design system behind this portfolio: Figma variables generated into tokens, and the React components built on them.', path: location.pathname });
}

/**
 * The public design system page: the studio's viewer, in its own route chunk so
 * the rest of the site never loads it. It reads its settings from the address,
 * so it mounts in the browser; the prerendered page holds its place until then.
 * The theme is the site's own, so it carries over both ways.
 *
 * Arriving by a link, RouteFocus focuses the placeholder before the page mounts;
 * the page then takes that focus to its heading, as RouteFocus does elsewhere.
 */
export default function DesignSystem() {
  const settings = useDisplaySettings();
  const [mounted, setMounted] = useState(false);
  const handoff = useRef(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted || !handoff.current) return;
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!heading) return;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }, [mounted]);
  if (!mounted) return <Placeholder onLeave={hadFocus => { handoff.current = hadFocus; }} />;
  return (
    <System
      theme={settings.resolvedTheme}
      onTheme={theme => { if (theme !== settings.resolvedTheme) settings.toggleTheme(); }}
      home="/"
      figma={figmaShared}
      changes={false}
    />
  );
}

/** The page's place before it mounts. As it goes, it says whether it held focus. */
function Placeholder({ onLeave }: { onLeave: (hadFocus: boolean) => void }) {
  const main = useRef<HTMLElement>(null);
  // A layout effect's cleanup runs before React removes the element, so focus is still on it.
  useLayoutEffect(() => {
    const element = main.current;
    return () => onLeave(element !== null && document.activeElement === element);
  }, [onLeave]);
  return <main ref={main} id="content" tabIndex={-1} aria-busy="true" />;
}

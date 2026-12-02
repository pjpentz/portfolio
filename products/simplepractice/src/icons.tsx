import type { SVGProps } from 'react';
import { ICONS, LOGO, type IconName } from './iconPaths.ts';

type Props = Omit<SVGProps<SVGSVGElement>, 'name'> & { name: IconName; size?: number };

/**
 * SimplePractice's icons, exported from Patrick's MBC Figma file and drawn in
 * currentColor. The markup is fixed strings from iconPaths.ts, so injecting it is safe.
 */
export function Icon({ name, size, ...props }: Props) {
  const icon = ICONS[name];
  const width = size ?? icon.width;
  const height = size !== undefined ? (size * icon.height) / icon.width : icon.height;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${icon.width} ${icon.height}`} fill="none" aria-hidden="true" {...props} dangerouslySetInnerHTML={{ __html: icon.svg }} />
  );
}

/** The SimplePractice wordmark from the top bar, 160 × 24. */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox={`0 0 ${LOGO.width} ${LOGO.height}`} fill="none" aria-hidden="true" {...props} dangerouslySetInnerHTML={{ __html: LOGO.svg }} />;
}

export type { IconName };

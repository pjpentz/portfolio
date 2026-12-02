import type { SVGProps } from 'react';
import { ICONS, type IconName } from './iconPaths.ts';

export type { IconName };

type Props = SVGProps<SVGSVGElement> & { name: IconName; size?: number };

/**
 * A traced Figma or Finder icon at its native box size unless `size` is given.
 * The markup is fixed strings from iconPaths.ts, so injecting it is safe.
 */
export function Icon({ name, size, ...props }: Props) {
  const { box, svg } = ICONS[name];
  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      width={size ?? box}
      height={size ?? box}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
      {...props}
    />
  );
}

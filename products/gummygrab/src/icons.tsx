import type { SVGProps } from 'react';
import { productPaths } from './productIcons.ts';

type Props = SVGProps<SVGSVGElement> & { size?: number; name: keyof typeof productPaths };

/** GummyGrab's own icons, filled with currentColor. */
export function ProductIcon({ name, size = 16, ...props }: Props) {
  const box = name === 'question' ? 12 : 16;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill="currentColor" aria-hidden="true" {...props}>
      {productPaths[name].map(d => <path key={d.slice(0, 24)} d={d} fillRule={name === 'section' ? 'evenodd' : undefined} />)}
    </svg>
  );
}

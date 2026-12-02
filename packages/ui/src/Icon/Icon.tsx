import { cx } from '../cx.ts';
import { ICONS, type IconName } from './paths.ts';
import './icon.css';

/** A 16 × 16 Figma icon in currentColor. Decorative: the control around it carries the name. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={cx('icon', className)} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {ICONS[name].map(path => (
        <path key={path.d} d={path.d} fill="currentColor" {...('evenOdd' in path ? { fillRule: 'evenodd', clipRule: 'evenodd' } : {})} />
      ))}
    </svg>
  );
}

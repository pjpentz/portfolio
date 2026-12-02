import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useTooltip } from '../behaviors/useTooltip.ts';
import { cx } from '../cx.ts';
import { Icon } from '../Icon/Icon.tsx';
import type { IconName } from '../Icon/paths.ts';
import { Tooltip } from '../Tooltip/Tooltip.tsx';
import '../behaviors/pressable.css';
import './display-control.css';

type Content =
  | { icon: IconName; text?: undefined; art?: undefined }
  | { text: string; icon?: undefined; art?: undefined }
  /** A drawn 16px icon of its own. */
  | { art: ReactNode; icon?: undefined; text?: undefined };

export type DisplayControlProps = Content & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  /** The accessible name. Keep it stable; put changing state in aria-pressed or a description. */
  label: string;
  tooltip?: string;
};

/** A 64 × 40 display-setting button with an icon, a drawn icon or short text. */
export function DisplayControl({ icon, text, art, label, tooltip, className, ...button }: DisplayControlProps) {
  const tip = useTooltip();
  return (
    <button type="button" {...button} {...tip.triggerProps(button)} aria-label={label} className={cx('display-control pressable', className)}>
      {icon ? <Icon name={icon} /> : (art ?? <span className="type-mono-sm">{text}</span>)}
      {tooltip && <Tooltip label={tooltip} open={tip.open} />}
    </button>
  );
}

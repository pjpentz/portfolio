import type { ReactNode } from 'react';
import { Action, type ActionProps } from '../behaviors/Action.tsx';
import { useTooltip } from '../behaviors/useTooltip.ts';
import { cx } from '../cx.ts';
import { Icon } from '../Icon/Icon.tsx';
import type { IconName } from '../Icon/paths.ts';
import { Tooltip } from '../Tooltip/Tooltip.tsx';
import type { DistributiveOmit } from '../types.ts';
import '../behaviors/pressable.css';
import './icon-button.css';

type Content =
  | { icon: IconName; art?: undefined }
  /** A drawn 16px icon of its own, such as the moving music bars. */
  | { art: ReactNode; icon?: undefined };

export type IconButtonProps = DistributiveOmit<ActionProps, 'children' | 'aria-label'> & Content & {
  /** The accessible name, and the tooltip unless `tooltip` says otherwise. */
  label: string;
  /** Different tooltip words, or false for none. */
  tooltip?: string | false;
  /** Where the tooltip sits: above, to the right in a vertical stack, or below at the top of the page. */
  tooltipSide?: 'top' | 'right' | 'bottom';
  /** Flush with the button's end, for a button at the edge of the screen. */
  tooltipAlign?: 'center' | 'end';
};

/** A 28px icon-only action with its own accessible name and a Tooltip. */
export function IconButton({ icon, art, label, tooltip, tooltipSide, tooltipAlign, className, ...action }: IconButtonProps) {
  const tip = useTooltip();
  const newTab = 'newTab' in action && action.newTab;
  return (
    <Action {...action} {...tip.triggerProps<HTMLElement>(action)} aria-label={newTab ? `${label} (opens in a new tab)` : label} className={cx('icon-button pressable', className)}>
      {icon ? <Icon name={icon} /> : art}
      {tooltip !== false && <Tooltip label={tooltip ?? label} open={tip.open} side={tooltipSide} align={tooltipAlign} />}
    </Action>
  );
}

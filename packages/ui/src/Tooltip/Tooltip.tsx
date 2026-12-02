import type { MouseEvent } from 'react';
import { cx } from '../cx.ts';
import { Icon } from '../Icon/Icon.tsx';
import type { IconName } from '../Icon/paths.ts';
import './tooltip.css';

/**
 * A supplemental label beside an icon action, 8px away: above it, to its right
 * where something sits above, as in a vertical stack, or below it for controls
 * at the top of a view. Visual only: the control it
 * belongs to carries the same words as its accessible name, and touch never shows
 * it. Place it inside the control and drive `open` with useTooltip(). A small `icon`
 * before the words can say what the control does where its own icon says what it
 * is, as Music's note does with a play.
 */
export function Tooltip({ label, icon, open = false, inline = false, side = 'top', align = 'center' }: {
  label: string;
  /** A small icon before the words, in the tooltip's own colour. */
  icon?: IconName;
  open?: boolean;
  /** Always visible in the flow, for documentation. */
  inline?: boolean;
  side?: 'top' | 'right' | 'bottom';
  /** Above or below, centred on the control, or flush with its end, for a control at the edge of the screen. */
  align?: 'center' | 'end';
}) {
  return (
    // Hoverable so the pointer can rest on it, but a click on it never activates the control it sits in.
    <span className={cx('tooltip type-label-sm', inline && 'is-inline', side !== 'top' && `is-${side}`, align === 'end' && 'is-end', icon && 'has-icon')} data-open={open || undefined} aria-hidden="true" onClick={stop}>
      {icon && <Icon name={icon} className="tooltip-icon" />}
      {label}
    </span>
  );
}

function stop(event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
}

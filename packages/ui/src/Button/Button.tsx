import { useRef } from 'react';
import { Action, type ActionProps } from '../behaviors/Action.tsx';
import { useStretch } from '../behaviors/useStretch.ts';
import { cx } from '../cx.ts';
import { Icon } from '../Icon/Icon.tsx';
import type { IconName } from '../Icon/paths.ts';
import type { DistributiveOmit } from '../types.ts';
import '../behaviors/pressable.css';
import './button.css';

export type ButtonProps = DistributiveOmit<ActionProps, 'children'> & {
  label: string;
  /** Leading icon. Leave it out for a text-only button (Figma: Show icon off). */
  icon?: IconName;
  /**
   * An icon that comes in after the label on hover and keyboard focus while the
   * button stretches to make room (useStretch), such as the external-link arrow
   * that says where LinkedIn leads. Touch screens keep the button as it is.
   */
  trailingIcon?: IconName;
  /** Ghost has no border at rest; Outline keeps a subtle one. */
  appearance?: 'ghost' | 'outline';
  /** Compact is 28px tall, Regular 36px. */
  size?: 'compact' | 'regular';
};

/** A text action. With href it's a link; without, a button. */
export function Button({ label, icon, trailingIcon, appearance = 'ghost', size = 'compact', className, ...action }: ButtonProps) {
  const own = useRef<HTMLElement | null>(null);
  useStretch(own, !!trailingIcon);
  const given = action.ref;
  // The stretch needs the element; a ref the caller passed still gets it.
  const ref = (node: HTMLElement | null) => {
    own.current = node;
    if (typeof given === 'function') given(node as never);
    else if (given) (given as { current: HTMLElement | null }).current = node;
  };
  const content = (
    <>
      {icon && <Icon name={icon} className="button-icon" />}
      <span className="type-label-sm">{label}</span>
    </>
  );
  return (
    <Action {...action} ref={ref} className={cx('button pressable', `is-${appearance}`, `is-${size}`, trailingIcon && 'is-stretch', className)}>
      {trailingIcon ? (
        <>
          <span className="button-body" data-stretch-part="">{content}</span>
          <span className="button-trail" data-stretch-trail="" aria-hidden="true"><Icon name={trailingIcon} className="button-icon" /></span>
        </>
      ) : content}
    </Action>
  );
}

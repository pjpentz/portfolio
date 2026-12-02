import type { ReactNode } from 'react';
import { Action, type LinkActionProps } from '../behaviors/Action.tsx';
import { cx } from '../cx.ts';
import { Icon } from '../Icon/Icon.tsx';
import type { IconName } from '../Icon/paths.ts';
import '../behaviors/touch-target.css';
import './link.css';

type Content =
  | { icon?: IconName; art?: undefined }
  /** A drawn 16px icon of its own, such as the resume's page. */
  | { art: ReactNode; icon?: undefined };

export type LinkProps = Omit<LinkActionProps, 'children'> & Content & {
  label: string;
};

/**
 * A text link with an optional leading icon, for a destination that doesn't need
 * a button's frame, such as Resume and LinkedIn. Quiet at rest; on hover the words
 * darken and take an underline, and a press on touch darkens them the same way.
 */
export function Link({ label, icon, art, className, ...action }: LinkProps) {
  return (
    <Action {...action} className={cx('link touch-target', className)}>
      {icon ? <Icon name={icon} /> : art}
      <span className="link-label type-label-sm">{label}</span>
    </Action>
  );
}

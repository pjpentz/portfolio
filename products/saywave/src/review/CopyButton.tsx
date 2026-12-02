import { at, type Tween } from '../motion.ts';
import { Check, Copy } from '../lucide.tsx';
import { IconButton } from './IconButton.tsx';

export type CopyButtonProps = {
  /** CopyButton's showCheck: the check replaces the copy icon after a successful copy. */
  showCheck: boolean;
  hover?: Tween;
  pressed?: boolean;
  /** Whether the "Copy text" tooltip is up: on 400 ms into a hover. */
  tooltip?: Tween;
  className?: string;
};

/**
 * Saywave's CopyButton (components/functional/CopyButton.tsx), props-only. The
 * app keeps the check for 1.2 s after a copy and disables the button for 1 s;
 * the scene decides when, and passes `showCheck`. Target: review.copy.
 */
export function CopyButton({ showCheck, hover, pressed, tooltip = at(false), className = '' }: CopyButtonProps) {
  return (
    <IconButton name="review.copy" className={className} hover={hover} pressed={pressed} tooltip={{ label: 'Copy text', side: 'left', shown: tooltip }}>
      {showCheck ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
    </IconButton>
  );
}

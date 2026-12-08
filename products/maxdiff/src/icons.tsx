// The survey's three Lucide icons (lucide-react 0.544.0, ISC), drawn as the
// tool draws them: 24 px artwork, a 2 px stroke in currentColor.
import type { ReactNode } from 'react';

type IconProps = { size: number; filled?: boolean };

const STAR = 'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z';

function Icon({ size, filled, children }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Most important; filled once picked. */
export const StarIcon = (props: IconProps) => <Icon {...props}><path d={STAR} /></Icon>;

/** Least important. */
export const XIcon = ({ size }: IconProps) => <Icon size={size}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;

/** The welcome card's estimated time. */
export const ClockIcon = ({ size }: IconProps) => <Icon size={size}><path d="M12 6v6l4 2" /><circle cx="12" cy="12" r="10" /></Icon>;

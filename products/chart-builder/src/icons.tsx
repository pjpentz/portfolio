// The chart builder's Lucide icons (lucide-react 0.487.0, ISC), drawn as the
// tool draws them: 24 px artwork, a 2 px stroke in currentColor.
import type { ReactNode } from 'react';

type IconProps = { size: number };

function Icon({ size, children }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const AXES = 'M3 3v16a2 2 0 0 0 2 2h16';

export const SparklesIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    <path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" />
  </Icon>
);
export const XIcon = ({ size }: IconProps) => <Icon size={size}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
export const ChevronLeftIcon = ({ size }: IconProps) => <Icon size={size}><path d="m15 18-6-6 6-6" /></Icon>;
export const ChevronRightIcon = ({ size }: IconProps) => <Icon size={size}><path d="m9 18 6-6-6-6" /></Icon>;
export const ChevronDownIcon = ({ size }: IconProps) => <Icon size={size}><path d="m6 9 6 6 6-6" /></Icon>;
export const ChevronUpIcon = ({ size }: IconProps) => <Icon size={size}><path d="m18 15-6-6-6 6" /></Icon>;
export const EyeIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
export const PenLineIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M12 20h9" />
    <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
  </Icon>
);

export const PencilIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
    <path d="m15 5 4 4" />
  </Icon>
);
export const SaveIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
    <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
    <path d="M7 3v4a1 1 0 0 0 1 1h7" />
  </Icon>
);
export const CircleHelpIcon = ({ size }: IconProps) => (
  <Icon size={size}><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></Icon>
);
export const EllipsisVerticalIcon = ({ size }: IconProps) => (
  <Icon size={size}><circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" /></Icon>
);
export const Settings2Icon = ({ size }: IconProps) => (
  <Icon size={size}><path d="M20 7h-9" /><path d="M14 17H5" /><circle cx="17" cy="17" r="3" /><circle cx="7" cy="7" r="3" /></Icon>
);
export const GridIcon = ({ size }: IconProps) => (
  <Icon size={size}><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M3 15h18" /><path d="M9 3v18" /><path d="M15 3v18" /></Icon>
);
export const ListIcon = ({ size }: IconProps) => (
  <Icon size={size}><path d="M3 12h.01" /><path d="M3 18h.01" /><path d="M3 6h.01" /><path d="M8 12h13" /><path d="M8 18h13" /><path d="M8 6h13" /></Icon>
);

/** The Configure Chart dialog's chart types: LineChart, BarChart3, BarChart4, AreaChart and PieChart. */
export const ChartLineIcon = ({ size }: IconProps) => <Icon size={size}><path d={AXES} /><path d="m19 9-5 5-4-4-3 3" /></Icon>;
export const ChartColumnIcon = ({ size }: IconProps) => <Icon size={size}><path d={AXES} /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></Icon>;
export const ChartColumnIncreasingIcon = ({ size }: IconProps) => <Icon size={size}><path d="M13 17V9" /><path d="M18 17V5" /><path d={AXES} /><path d="M8 17v-3" /></Icon>;
export const ChartAreaIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d={AXES} />
    <path d="M7 11.207a.5.5 0 0 1 .146-.353l2-2a.5.5 0 0 1 .708 0l3.292 3.292a.5.5 0 0 0 .708 0l4.292-4.292a.5.5 0 0 1 .854.353V16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" />
  </Icon>
);
export const ChartPieIcon = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
  </Icon>
);

import type { SVGProps } from 'react';

// GummyGrab's icons are in @portfolio/ui-gummygrab; Chrome's in @portfolio/demo-kit.

type Props = SVGProps<SVGSVGElement> & { size?: number };

/** Outline icons for Finder, Figma and Quick actions (24px grid, Lucide-style). */
const lines = {
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'm21 21-4.3-4.3'],
  chevronsRight: ['m6 17 5-5-5-5', 'm13 17 5-5-5-5'],
  imageSearch: ['M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6', 'm3 16 5-5 4 4', 'M17.5 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'm21.5 22.5-1.8-1.8'],
  removeBackground: ['M4 8V5a1 1 0 0 1 1-1h3', 'M16 4h3a1 1 0 0 1 1 1v3', 'M20 16v3a1 1 0 0 1-1 1h-3', 'M8 20H5a1 1 0 0 1-1-1v-3', 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', 'M8 17a4 4 0 0 1 8 0'],
  boost: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z', 'M7 9v6', 'M7 12h3', 'M10 9v6', 'M13 9v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2Z'],
  quickSection: ['M4 4h12a1 1 0 0 1 1 1v4', 'M3 5v14a1 1 0 0 0 1 1h7', 'M3 9h14'],
  // Figma's tab bar.
  house: ['M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8', 'M3 10a2 2 0 0 1 .7-1.53l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z'],
  penTool: ['M15.7 21.3a1 1 0 0 1-1.4 0l-1.6-1.6a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4Z', 'm18 13-1.4-6.9a1 1 0 0 0-.7-.8L3.2 2a1 1 0 0 0-1.2 1.2l3.3 12.7a1 1 0 0 0 .8.7L13 18', 'm2.3 2.3 7.3 7.3', 'M11 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
  plus: ['M5 12h14', 'M12 5v14'],
  panel: ['M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z', 'M4 8h16', 'M8 4v4', 'M14 4v4'],
};

export function LineIcon({ name, size = 16, strokeWidth = 1.75, ...props }: Props & { name: keyof typeof lines }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {lines[name].map(d => <path key={d} d={d} />)}
    </svg>
  );
}

/** The lightning on Quick Section's icon. */
export function BoltIcon({ size = 10 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </svg>
  );
}

/** GoFullPage's label icon on Patrick's canvas: a camera (Material Symbols). */
export function CameraIcon({ size = 32 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
      <path d="M480-260q75 0 127.5-52.5T660-440q0-75-52.5-127.5T480-620q-75 0-127.5 52.5T300-440q0 75 52.5 127.5T480-260Zm0-80q-42 0-71-29t-29-71q0-42 29-71t71-29q42 0 71 29t29 71q0 42-29 71t-71 29ZM160-120q-33 0-56.5-23.5T80-200v-480q0-33 23.5-56.5T160-760h126l74-80h240l74 80h126q33 0 56.5 23.5T880-680v480q0 33-23.5 56.5T800-120H160Z" />
    </svg>
  );
}

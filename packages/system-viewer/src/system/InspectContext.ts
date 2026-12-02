import { createContext, useContext } from 'react';
import type { Target, View } from './data.ts';

export type Inspect = {
  view: View;
  hover: (target: Target, element: HTMLElement) => void;
  leave: (immediate?: boolean) => void;
  inspect: (target: Target, element?: HTMLElement) => void;
  close: () => void;
  inspected: Target | null;
  /** Whether to mark what the last sync changed. */
  changes: boolean;
};
export const InspectContext = createContext<Inspect | null>(null);
export function useInspect() {
  const value = useContext(InspectContext);
  if (!value) throw new Error('useInspect outside InspectProvider');
  return value;
}

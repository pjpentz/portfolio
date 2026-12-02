import type { CSSProperties, ReactNode } from 'react';

/**
 * An app's window with no browser around it: the shared window look, clipping
 * what it holds. The app draws its own frame, so the product carries the shot.
 */
export function AppWindow({ style, children }: { style?: CSSProperties; children?: ReactNode }) {
  return <div className="kit-window" style={style}>{children}</div>;
}

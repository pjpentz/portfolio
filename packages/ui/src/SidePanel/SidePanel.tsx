import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { motionTokens } from '@portfolio/tokens';
import { usePresence } from '../behaviors/usePresence.ts';
import { useSurface } from '../behaviors/useSurface.ts';
import { CloseIcon } from '../Icon/drawn.tsx';
import { IconButton } from '../IconButton/IconButton.tsx';
import './side-panel.css';

export type SidePanelProps = {
  open: boolean;
  onClose: () => void;
  /** The button that opened it, which focus goes back to. */
  trigger: RefObject<HTMLElement | null>;
  /** Its title, top left, and the dialog's name. */
  label: string;
  id?: string;
  children: ReactNode;
};

/**
 * A side sheet: a panel that slides in from the right over the page, the page's
 * own colour, while a soft scrim fades over the page, which stays where it is
 * (Patrick, November 3, 2026). Its title sits top left and Close top right, where
 * the header's last button is, a divider under them. While it's open the page is
 * inert and doesn't scroll; Escape, Close or a click on the scrim closes it, and
 * focus goes back to the button that opened it. With reduced motion it fades in
 * instead of sliding.
 */
export function SidePanel({ open, onClose, trigger, label, id, children }: SidePanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const present = usePresence(open, motionTokens.duration.slow.value);
  // Declared before useSurface, so the page is live again before focus goes back to its button.
  usePageHeld(open);
  useSurface({ open, onClose, panel, trigger });
  // Into the body, beside the page rather than inside it, once the page is in the browser.
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;
  return createPortal(
    <>
      <div className="side-panel-scrim" aria-hidden="true" data-open={open || undefined} hidden={!present || undefined} />
      <div ref={panel} id={id} className="side-panel" role="dialog" aria-modal="true" aria-label={label} data-open={open || undefined} inert={!open || undefined} hidden={!present || undefined}>
        <div className="side-panel-bar">
          <h2 className="side-panel-title type-label-sm">{label}</h2>
          <IconButton art={<CloseIcon />} label="Close" tooltipSide="bottom" tooltipAlign="end" onClick={onClose} />
        </div>
        <div className="side-panel-body">{children}</div>
      </div>
    </>,
    host,
  );
}

/** The parts of the page that go still while the panel is open. */
const PAGE = '.site-sheet, .after-hours, .display-rail';

/**
 * Marks the root while the panel is open, so the page doesn't scroll (site.css), and
 * makes the page inert. A scrollbar that takes room, as Windows draws it, leaves
 * padding as wide as it was, so the page doesn't widen under the sheet.
 */
function usePageHeld(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const parts = [...document.querySelectorAll<HTMLElement>(PAGE)].filter(part => !part.inert);
    root.style.setProperty('--side-panel-scrollbar', `${window.innerWidth - root.clientWidth}px`);
    root.dataset.sidePanel = '';
    parts.forEach(part => { part.inert = true; });
    return () => {
      delete root.dataset.sidePanel;
      root.style.removeProperty('--side-panel-scrollbar');
      parts.forEach(part => { part.inert = false; });
    };
  }, [open]);
}

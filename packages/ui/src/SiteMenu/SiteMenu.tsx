import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Action } from '../behaviors/Action.tsx';
import { DisplayOptions } from '../DisplayOptions/DisplayOptions.tsx';
import { Icon } from '../Icon/Icon.tsx';
import { FileIcon, MenuIcon } from '../Icon/drawn.tsx';
import { useMediaQuery } from '../behaviors/useMediaQuery.ts';
import { IconButton } from '../IconButton/IconButton.tsx';
import { useMusic } from '../music/useMusic.ts';
import { MusicControl } from '../MusicControl/MusicControl.tsx';
import { SidePanel } from '../SidePanel/SidePanel.tsx';
import '../behaviors/pressable.css';
import './site-menu.css';

export type SiteMenuProps = {
  linkedinHref: string;
  /** The resume page. */
  resumeHref: string;
};

/**
 * The header's menu below 1024 px, where Resume, LinkedIn and the display rail have
 * no room (Patrick, November 3, 2026): a button with three lines that opens a side
 * sheet over the page (SidePanel). In it, the resume and LinkedIn as rows, each a
 * quiet tile with what it is and its name; LinkedIn's ends with the arrow that
 * says it leaves the site. Then Theme, Typeface and Music (DisplayOptions).
 * Choosing Resume closes the menu, since the page changes under it.
 *
 * Once music has played, Music's button stays beside the menu's for the rest of the
 * visit, pause while it plays and the note after, so a visitor can always stop it
 * without opening the menu. It comes and goes with the header.
 *
 * Widened to 1024 or more while it's open, it closes, since its button goes and
 * Resume and LinkedIn come back; keyboard focus that was in it moves to Resume.
 */
export function SiteMenu({ linkedinHref, resumeHref }: SiteMenuProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const handOff = useRef(false);
  useEffect(() => {
    if (!desktop || !open) return;
    // Whether keyboard focus was in the menu, read before it closes and lets focus go.
    handOff.current = document.getElementById(id)?.contains(document.activeElement) ?? false;
    setOpen(false);
  }, [desktop, open, id]);
  // The panel gives focus back to its button, hidden now; it goes to the header's first action instead.
  useEffect(() => {
    if (open || !handOff.current) return;
    handOff.current = false;
    trigger.current?.closest('.site-header')?.querySelector<HTMLElement>('.site-header-actions :is(a, button)')?.focus({ preventScroll: true });
  }, [open]);
  const { on } = useMusic();
  const [played, setPlayed] = useState(on);
  useEffect(() => { if (on) setPlayed(true); }, [on]);
  return (
    <div className="site-menu">
      {played && <MusicControl place="rail" tooltipSide="bottom" drawn={!desktop} />}
      <IconButton
        ref={trigger}
        art={<MenuIcon />}
        label="Menu"
        tooltip={open ? false : 'Menu'}
        tooltipSide="bottom"
        tooltipAlign="end"
        className="site-menu-button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      />
      <SidePanel id={id} open={open} onClose={close} trigger={trigger} label="Menu">
        <ul className="site-menu-links" role="list">
          <li>
            <Action className="site-menu-link pressable" href={resumeHref} onClick={close} data-autofocus="">
              <Row tile={<FileIcon />}>Resume</Row>
            </Action>
          </li>
          <li>
            <Action className="site-menu-link pressable" href={linkedinHref} newTab>
              <Row tile={<Icon name="linkedin" />} end={<Icon name="external" />}>LinkedIn</Row>
            </Action>
          </li>
        </ul>
        <DisplayOptions />
      </SidePanel>
    </div>
  );
}

/** A row's parts: its tile, its words, and at its end, when it leaves the site, the arrow that says so. */
function Row({ tile, end, children }: { tile: ReactNode; end?: ReactNode; children: ReactNode }) {
  return (
    <>
      <span className="site-menu-tile" aria-hidden="true">{tile}</span>
      <span className="site-menu-text type-label-md">{children}</span>
      {end && <span className="site-menu-end" aria-hidden="true">{end}</span>}
    </>
  );
}

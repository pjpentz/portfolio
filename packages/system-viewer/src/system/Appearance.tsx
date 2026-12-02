import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { Tooltip, useTooltip } from '@portfolio/ui';
import { CardsIcon, CheckIcon, MenuIcon, MoonIcon, SunIcon, TableIcon } from './icons.tsx';

/**
 * The view controls at the top of the design system navigation: theme, typeface
 * and view, as icon buttons with the site's own tooltip below each. A toggle shows
 * what it switches to, in its icon and its tooltip; a menu names its setting.
 * Mouse hover and keyboard focus show a tooltip, Escape dismisses it.
 */

export type Option = { value: string; label: string; style?: CSSProperties };

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="ds-toolbar" role="group" aria-label="View">{children}</div>;
}

export function ThemeButton({ theme, onTheme }: { theme: 'light' | 'dark'; onTheme: (theme: 'light' | 'dark') => void }) {
  const next = theme === 'dark' ? 'light' : 'dark';
  const tip = useTooltip();
  return (
    <button type="button" className="ds-tool" aria-label={`Switch to ${next} theme`} onClick={() => onTheme(next)} {...tip.triggerProps()}>
      {next === 'dark' ? <MoonIcon /> : <SunIcon />}
      <Tooltip label={next === 'dark' ? 'Dark theme' : 'Light theme'} open={tip.open} side="bottom" />
    </button>
  );
}

/** Switches every foundation between cards and tables. Components and icons stay as cards. */
export function ViewButton({ table, onChange }: { table: boolean; onChange: (table: boolean) => void }) {
  const tip = useTooltip();
  const label = table ? 'Card view' : 'Table view';
  return (
    <button type="button" className="ds-tool" aria-label={`Switch to ${label.toLowerCase()}`} onClick={() => onChange(!table)} {...tip.triggerProps()}>
      {table ? <CardsIcon /> : <TableIcon />}
      <Tooltip label={label} open={tip.open} side="bottom" />
    </button>
  );
}

/** Phones only: opens the section links below the bar, as a disclosure. */
export function SectionsButton({ ref, open, onToggle }: { ref: Ref<HTMLButtonElement>; open: boolean; onToggle: () => void }) {
  const tip = useTooltip();
  return (
    <button ref={ref} type="button" className="ds-tool ds-nav-more" aria-label="Sections" aria-expanded={open} aria-controls="ds-nav-sections" onClick={onToggle} {...tip.triggerProps()}>
      <MenuIcon />
      <Tooltip label="Sections" open={tip.open && !open} side="bottom" />
    </button>
  );
}

/** An icon button that opens a single-choice menu. Arrow keys move, Enter picks, Escape closes. */
export function MenuButton({ label, icon, value, options, onChange }: { label: string; icon: ReactNode; value: string; options: readonly Option[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = options.find(o => o.value === value);
  const tip = useTooltip();
  // Focus coming back from the menu doesn't bring the tooltip with it, until the pointer or focus leaves.
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    if (!open) return;
    const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    (items().find(i => i.getAttribute('aria-checked') === 'true') ?? items()[0])?.focus();
    const onDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && !button.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const close = () => { setOpen(false); setQuiet(true); button.current?.focus(); };
  const onKey = (event: KeyboardEvent) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const move = (i: number) => { event.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
    if (event.key === 'ArrowDown') move(at + 1);
    else if (event.key === 'ArrowUp') move(at - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === 'Tab') { button.current?.focus(); setOpen(false); }
  };

  return (
    <div className="ds-menu-anchor" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button
        ref={button}
        type="button"
        className="ds-tool"
        aria-label={`${label}: ${current?.label ?? value}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(o => !o)}
        onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); } }}
        {...tip.triggerProps({ onPointerEnter: () => setQuiet(false), onBlur: () => setQuiet(false) })}
      >
        {icon}
        <Tooltip label={label} open={tip.open && !open && !quiet} side="bottom" />
      </button>
      {open && (
        <div id={id} ref={menu} role="menu" aria-label={label} className="ds-menu" onKeyDown={onKey}>
          <p className="ds-menu-title type-label-sm" aria-hidden="true">{label}</p>
          {options.map(o => (
            <button key={o.value} type="button" role="menuitemradio" aria-checked={o.value === value} tabIndex={-1} onClick={() => { onChange(o.value); close(); }}>
              <span className="ds-menu-label type-label-md" style={o.style}>{o.label}</span>
              <span className="ds-menu-check">{o.value === value && <CheckIcon />}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

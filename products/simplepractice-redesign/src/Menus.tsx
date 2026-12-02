import type { CSSProperties, ReactNode } from 'react';
import { clamp01, mix, smooth } from '@portfolio/demo-engine';
import { cx, target } from '@portfolio/demo-engine/react';
import { COLORS, EXTRAS, NAV_STYLES, RAIL, states, type Appearance, type Mode, type NavStyle, type RailEntry, type RailItem, type ThemeColor } from './AppShell.tsx';
import { Icon } from './icons.tsx';

/*
 The rail's two menus, new design work: Figma has neither. Both are floating
 layers for AppShell's `overlay`, props only like the rest of the product.
 `appear` (0..1) fades and lifts a menu in, so scenes can open it on their
 timeline; the prototype passes 1 and animates the wrapper itself.
*/

type Interaction = { hover?: string; pressed?: string; focus?: string };

export const NAV_LABELS: Record<NavStyle, string> = { white: 'White', 'gray-white': 'Gray-white', 'light-gray': 'Light gray', 'dark-light': 'Dark-light', full: 'Full color' };
export const COLOR_LABELS: Record<ThemeColor, string> = { sun: 'Sun', lavender: 'Lavender', red: 'Rose', green: 'Green', blue: 'Sky' };
/**
 * Two more swatches that only fill out the row, so the menu doesn't look
 * unfinished (Patrick, October 30, 2026). They have no theme behind them and
 * nothing picks them; their colors are in colors.css.
 */
const PLACEHOLDER_SWATCHES = ['teal', 'orange'] as const;
/** The Mode control's choice. "system" follows the operating system. */
export type ModeChoice = Mode | 'system';

function Popover({ className, style, appear = 1, children }: { className: string; style?: CSSProperties; appear?: number; children: ReactNode }) {
  if (appear <= 0) return null;
  const lift = (1 - appear) * 4;
  return (
    <div className={cx('spr-popover', className)} style={{ ...style, opacity: Math.min(1, appear), transform: appear < 1 ? `translateY(${lift}px) scale(${0.98 + 0.02 * appear})` : undefined }}>
      {children}
    </div>
  );
}

/* ---------- More ---------- */

/** The More menu's fixed geometry, so a scene can aim a drag at an exact slot. */
export const MORE_MENU = { left: 84, width: 256, padding: 6, heading: 28, row: 36, separator: 13, footer: 45 } as const;
const entryHeight = (entry: RailEntry) => (entry === 'divider' ? MORE_MENU.separator : MORE_MENU.row);

/** The menu's height for a list order. */
export const moreMenuHeight = (order: readonly RailEntry[]) =>
  MORE_MENU.padding * 2 + MORE_MENU.heading + order.reduce((sum, entry) => sum + entryHeight(entry), 0) + MORE_MENU.footer;

/** A row's top inside the menu, in px from the menu's top edge. */
export function moreMenuRowTop(order: readonly RailEntry[], entry: RailEntry) {
  let y = MORE_MENU.padding + MORE_MENU.heading;
  for (const e of order) {
    if (e === entry) return y;
    y += entryHeight(e);
  }
  return y;
}

/** The order after moving `id` to sit just before `before`. */
export function moveEntry(order: readonly RailEntry[], id: RailEntry, before: RailEntry): RailEntry[] {
  const rest = order.filter(e => e !== id);
  const at = rest.indexOf(before);
  return at < 0 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)];
}

export type MoreMenuProps = Interaction & {
  /** Every section and the line, in the rail's order, shown or not. */
  order: readonly RailEntry[];
  /** Sections the rail leaves out: their toggles are off. */
  hidden: readonly RailItem[];
  /** A toggle being switched, 0..1 from off to on, so a scene can slide it. */
  switching?: { id: RailItem; on: number };
  /** The row being dragged and how far it has moved from its place, in px; negative is up. */
  drag?: { id: Exclude<RailEntry, 'divider'>; dy: number };
  /**
   * The row showing its drag handle, as when the pointer is over it, with
   * `shown` 0..1 so a scene can fade it in and out. Without it, a row shows
   * its handle while `hover` is on the row, its toggle or its handle. The
   * dragged row always shows its handle.
   */
  handle?: { id: Exclude<RailEntry, 'divider'>; shown: number };
  /** Whether the rail shows labels under its icons. */
  labels?: boolean;
  /** Frame y of the More item's bottom edge; the menu opens upward beside it. */
  bottom: number;
  appear?: number;
};

/**
 * Personalizing the rail. The menu lists every section in the rail's order,
 * each with a toggle to show or hide it and a handle to drag it somewhere else,
 * and the line between the main sections and the rest. Handles show only on
 * the row under the pointer and on the row being dragged, so the list stays
 * quiet at rest. While a row is dragged, each row it passes slides out of its
 * way as the dragged row's middle crosses into it. Cursor targets: more-<id>,
 * toggle-<id>, handle-<id>, more-labels.
 */
export function MoreMenu({ order, hidden, switching, drag, handle, labels = false, bottom, appear, ...s }: MoreMenuProps) {
  const pointedAt = (entry: RailEntry) => [`more-${entry}`, `toggle-${entry}`, `handle-${entry}`].includes(s.hover ?? '');
  const height = moreMenuHeight(order);
  const draggedTop = drag ? moreMenuRowTop(order, drag.id) : 0;
  const draggedMiddle = draggedTop + MORE_MENU.row / 2 + (drag?.dy ?? 0);
  const fromIndex = drag ? order.indexOf(drag.id) : -1;
  return (
    <Popover className="spr-more" style={{ top: bottom - height, height }} appear={appear}>
      <h3 className="spr-menu-heading">Navigation</h3>
      {order.map((entry, i) => {
        const top = moreMenuRowTop(order, entry);
        const h = entryHeight(entry);
        // Rows between the dragged row and where it's headed make room for it.
        let shift = 0;
        if (drag && entry !== drag.id) {
          const middle = top + h / 2;
          if (i < fromIndex) shift = MORE_MENU.row * smooth((middle + h / 2 - draggedMiddle) / (h / 2));
          else shift = -MORE_MENU.row * smooth((draggedMiddle - (middle - h / 2)) / (h / 2));
        }
        if (entry === 'divider') return <span key="divider" className="spr-more-separator" style={{ top, transform: shift ? `translateY(${shift}px)` : undefined }} />;
        const extra = EXTRAS.find(e => e.id === entry);
        const row = RAIL.find(r => r.id === entry) ?? extra;
        if (!row) return null;
        const dragging = drag?.id === entry;
        const on = !hidden.includes(entry);
        const grip = dragging ? 1 : handle ? (handle.id === entry ? clamp01(handle.shown) : 0) : pointedAt(entry) ? 1 : 0;
        return (
          <span
            key={entry}
            className={cx('spr-menu-row spr-more-row', dragging && 'is-dragging', ...states(`more-${entry}`, s))}
            style={{ top, transform: dragging ? `translateY(${drag?.dy ?? 0}px)` : shift ? `translateY(${shift}px)` : undefined }}
            {...target(`more-${entry}`, 'pointingHand')}
          >
            <span className={cx('spr-handle', ...states(`handle-${entry}`, s))} style={grip < 1 ? { opacity: grip } : undefined} {...target(`handle-${entry}`, 'pointingHand')}><Grip /></span>
            <span className="spr-more-icon"><Icon name={row.icon} size={16} /></span>
            <span className="spr-menu-label">{row.label}</span>
            <Switch on={switching?.id === entry ? switching.on : on ? 1 : 0} name={`toggle-${entry}`} s={s} small />
          </span>
        );
      })}
      <span className="spr-menu-separator spr-more-foot" style={{ top: height - MORE_MENU.padding - MORE_MENU.footer }} />
      <span className={cx('spr-menu-row spr-more-labels', ...states('more-labels', s))} style={{ top: height - MORE_MENU.padding - 32 }} {...target('more-labels', 'pointingHand')}>
        <span className="spr-menu-label">Show labels</span>
        <Switch on={labels ? 1 : 0} />
      </span>
    </Popover>
  );
}

/**
 * A toggle. `on` runs 0..1, so the knob can slide and the track fill in as a
 * scene switches it. `small` is the More menu's, sized to sit in a row.
 */
function Switch({ on, name, s, small }: { on: number; name?: string; s?: Interaction; small?: boolean }) {
  const p = clamp01(on);
  const travel = small ? 10 : 12;
  return (
    <span
      className={cx('spr-switch', small && 'is-small', p >= 1 && 'is-on', ...(name && s ? states(name, s) : []))}
      style={p > 0 && p < 1 ? { background: `color-mix(in oklab, var(--switch-on) ${Math.round(p * 100)}%, var(--switch-off))` } : undefined}
      {...(name ? target(name, 'pointingHand') : {})}
    >
      <span style={p > 0 && p < 1 ? { transform: `translateX(${travel * p}px)`, background: `color-mix(in oklab, var(--knob-on) ${Math.round(p * 100)}%, var(--knob-off))` } : undefined} />
    </span>
  );
}

/** A drag handle: two columns of three dots. */
function Grip() {
  return (
    <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true">
      {[3, 8, 13].flatMap(y => [2.5, 7.5].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" fill="currentColor" />))}
    </svg>
  );
}

/* ---------- Account ---------- */

export type AccountMenuProps = Interaction & {
  appearance: Appearance;
  /** The Mode control's choice; defaults to the appearance's mode. */
  modeChoice?: ModeChoice;
  /** 0 shows the menu, 1 the Appearance panel; in between they slide. */
  panel?: number;
  appear?: number;
};

const AVATAR = new URL('./assets/clinician.avif', import.meta.url).href;

const MENU = { width: 240, height: 230 };
const PANEL = { width: 304, height: 280 };
export const ACCOUNT_POPOVER = { left: 72, bottom: 16, menu: MENU, panel: PANEL };

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/**
 * The avatar's menu. Appearance drills into a panel in the same popover, which
 * grows to fit it while the menu slides out left and the panel slides in.
 * Cursor targets: account-appearance, account-settings, account-help,
 * account-signout, appearance-back, mode-<light|dark|system>, nav-<style>,
 * color-<color>.
 */
export function AccountMenu({ appearance, modeChoice, panel = 0, appear, ...s }: AccountMenuProps) {
  const p = ease(clamp01(panel));
  const size = { width: mix(MENU.width, PANEL.width, p), height: mix(MENU.height, PANEL.height, p) };
  return (
    <Popover className="spr-account" style={size} appear={appear}>
      {p < 1 && (
        <div className="spr-account-view" style={{ width: MENU.width, opacity: 1 - p, transform: `translateX(${-24 * p}px)` }}>
          <div className="spr-account-head">
            <img src={AVATAR} alt="" />
            <span>
              <b>Hitesh Solanki</b>
              <span>Practice owner</span>
            </span>
          </div>
          <span className="spr-menu-separator" />
          <MenuRow name="account-appearance" s={s} label="Appearance" chevron />
          <MenuRow name="account-settings" s={s} label="Settings" />
          <MenuRow name="account-help" s={s} label="Help center" />
          <span className="spr-menu-separator" />
          <MenuRow name="account-signout" s={s} label="Sign out" />
        </div>
      )}
      {p > 0 && (
        <div className="spr-account-view spr-appearance" style={{ width: PANEL.width, opacity: p, transform: `translateX(${24 * (1 - p)}px)` }}>
          <AppearancePanel appearance={appearance} modeChoice={modeChoice ?? appearance.mode} s={s} />
        </div>
      )}
    </Popover>
  );
}

function MenuRow({ name, s, label, chevron }: { name: string; s: Interaction; label: string; chevron?: boolean }) {
  return (
    <span className={cx('spr-menu-row', ...states(name, s))} {...target(name, 'pointingHand')}>
      <span className="spr-menu-label">{label}</span>
      {chevron && <Icon name="chevronRightSm" size={16} className="spr-menu-chevron" />}
    </span>
  );
}

const MODES: { id: ModeChoice; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match system' },
];

function AppearancePanel({ appearance, modeChoice, s }: { appearance: Appearance; modeChoice: ModeChoice; s: Interaction }) {
  return (
    <>
      <div className="spr-appearance-head">
        <span className={cx('spr-back-button', ...states('appearance-back', s))} {...target('appearance-back', 'pointingHand')}><Icon name="chevronLeftSm" size={16} /></span>
        <h3>Appearance</h3>
      </div>

      <section className="spr-appearance-section">
        <h4>Mode</h4>
        <span className="spr-segmented spr-mode">
          {MODES.map(mode => (
            <span key={mode.id} className={cx(mode.id === modeChoice && 'is-selected', ...states(`mode-${mode.id}`, s))} {...target(`mode-${mode.id}`, 'pointingHand')}>{mode.label}</span>
          ))}
        </span>
      </section>

      <section className="spr-appearance-section">
        <h4>Navigation<span>{NAV_LABELS[appearance.nav]}</span></h4>
        <span className="spr-thumbs">
          {NAV_STYLES.map(nav => (
            <span key={nav} className={cx('spr-thumb', nav === appearance.nav && 'is-selected', ...states(`nav-${nav}`, s))} data-nav={nav} data-mode={appearance.mode} {...target(`nav-${nav}`, 'pointingHand')}>
              <span className="spr-thumb-rail"><i /></span>
              <span className="spr-thumb-side"><i /><b /><b /></span>
              <span className="spr-thumb-page"><i /><b /><b /><b /></span>
            </span>
          ))}
        </span>
      </section>

      <section className="spr-appearance-section">
        <h4>Color<span>{COLOR_LABELS[appearance.color]}</span></h4>
        <span className="spr-swatches">
          {COLORS.map(color => (
            <span key={color} className={cx('spr-swatch', color === appearance.color && 'is-selected', ...states(`color-${color}`, s))} data-color={color} {...target(`color-${color}`, 'pointingHand')} />
          ))}
          {PLACEHOLDER_SWATCHES.map(color => <span key={color} className="spr-swatch" data-color={color} />)}
        </span>
      </section>
    </>
  );
}

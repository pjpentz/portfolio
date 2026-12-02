import type { CSSProperties, ReactNode } from 'react';
import { clamp01, mix } from '@portfolio/demo-engine';
import { cx, target } from '@portfolio/demo-engine/react';
import { Icon, Logo, type IconName } from './icons.tsx';
import { RECENT, WEEK, type Week } from './sample.ts';
import { pillAt, type Pill } from './indicator.ts';

export const COLORS = ['sun', 'lavender', 'red', 'green', 'blue'] as const;
export const NAV_STYLES = ['white', 'gray-white', 'light-gray', 'dark-light', 'full'] as const;
export type ThemeColor = (typeof COLORS)[number];
export type NavStyle = (typeof NAV_STYLES)[number];
export type Mode = 'light' | 'dark';
export type Appearance = { mode: Mode; nav: NavStyle; color: ThemeColor };
export const DEFAULT_APPEARANCE: Appearance = { mode: 'light', nav: 'light-gray', color: 'sun' };

/** The pages the redesign draws. The profile lives under Clients. */
export type Page = 'calendar' | 'inbox' | 'clients' | 'profile';
/** Sections that live under More until someone pins them to the rail. */
export type ExtraItem = 'tasks' | 'marketing' | 'supervision';
export type RailItem = 'home' | 'calendar' | 'clients' | 'billing' | 'insights' | 'inbox' | 'more' | ExtraItem;

type RailRow = { id: RailItem; label: string; y: number; icon: IconName; active?: IconName; size: number };

/** Rail rows top to bottom, with their y in the 900px frame, before anything is pinned. */
export const RAIL: RailRow[] = [
  { id: 'home', label: 'Home', y: 120, icon: 'home', size: 22.5 },
  { id: 'calendar', label: 'Calendar', y: 172, icon: 'calendarOutline', active: 'calendar', size: 20 },
  { id: 'clients', label: 'Clients', y: 224, icon: 'clients', active: 'clientsActive', size: 20 },
  { id: 'billing', label: 'Billing', y: 276, icon: 'billing', size: 20 },
  { id: 'insights', label: 'Insights', y: 328, icon: 'insights', size: 20 },
  { id: 'inbox', label: 'Inbox', y: 416, icon: 'inbox', active: 'inboxActive', size: 20 },
  { id: 'more', label: 'More', y: 468, icon: 'more', size: 20 },
];

/** What More holds, in the order its menu lists them. */
export const EXTRAS: { id: ExtraItem; label: string; icon: IconName; size: number }[] = [
  { id: 'tasks', label: 'Tasks', icon: 'listCheck', size: 20 },
  { id: 'marketing', label: 'Marketing', icon: 'globe', size: 20 },
  { id: 'supervision', label: 'Supervision', icon: 'sbSupervision', size: 20 },
];

/** A section pinned from More. `in` runs 0..1 while it slides into the rail. */
export type Pinned = { id: ExtraItem; in?: number };

const ROW_STEP = 52;

const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

/** A rail entry in order: a section, or the line between the main sections and the rest. More always ends the rail. */
export type RailEntry = Exclude<RailItem, 'more'> | 'divider';
/** The rail as it ships: the main sections, the line, then Inbox. */
export const DEFAULT_ORDER: readonly RailEntry[] = ['home', 'calendar', 'clients', 'billing', 'insights', 'divider', 'inbox'];
/** Every section and the line, as the More menu lists them before anyone changes anything. */
export const ALL_ENTRIES: readonly RailEntry[] = [...DEFAULT_ORDER, 'tasks', 'marketing', 'supervision'];

type PlacedRow = RailRow & { appear: number };
/** Where everything on the rail sits: rows, More last, and the line. */
export type RailLayout = { rows: PlacedRow[]; divider: number };

const ROW_INFO = new Map<RailItem, Omit<RailRow, 'y'>>([...RAIL, ...EXTRAS].map(({ id, ...row }) => [id, { id, ...row }]));
/** The line's slot is taller than a row's: 24px either side of it. */
const DIVIDER_STEP = 88;

/**
 * Lays the rail out top to bottom in `order`. `entering` (0..1) is how far a
 * section being added has come in: its slot opens first, then it fades and
 * grows into it, the way an app inserts a row. Running it back to 0 takes
 * a section out the same way.
 */
export function railLayout(order: readonly RailEntry[], entering: Partial<Record<RailItem, number>> = {}): RailLayout {
  const rows: PlacedRow[] = [];
  let y = 120;
  let divider = 392;
  for (const entry of order) {
    if (entry === 'divider') {
      divider = y + 12;
      y += DIVIDER_STEP - ROW_STEP;
      continue;
    }
    const info = ROW_INFO.get(entry);
    if (!info) continue;
    const p = entering[entry] ?? 1;
    rows.push({ ...info, y, appear: easeOut(clamp01((p - 0.35) / 0.65)) });
    y += ROW_STEP * easeInOut(clamp01(p / 0.6));
  }
  const more = ROW_INFO.get('more');
  if (more) rows.push({ ...more, y, appear: 1 });
  return { rows, divider };
}

/** Between two layouts of the same sections, for a reorder: each row glides from its old place to its new one. */
export function mixRail(from: RailLayout, to: RailLayout, p: number): RailLayout {
  return {
    rows: to.rows.map(row => {
      const before = from.rows.find(r => r.id === row.id);
      return before ? { ...row, y: mix(before.y, row.y, p) } : row;
    }),
    divider: mix(from.divider, to.divider, p),
  };
}

/** The rail's rows with pinned sections placed under Inbox and More pushed down to make room. */
export function railRows(pinned: readonly Pinned[] = []): PlacedRow[] {
  return railLayout([...DEFAULT_ORDER, ...pinned.map(pin => pin.id)], Object.fromEntries(pinned.map(pin => [pin.id, pin.in ?? 1]))).rows;
}

export const railItemOf = (page: Page): RailItem => (page === 'profile' ? 'clients' : page);
export const railY = (item: RailItem, pinned: readonly Pinned[] = []) => railRows(pinned).find(r => r.id === item)?.y ?? 0;

export type AppShellProps = {
  appearance: Appearance;
  page: Page;
  /** The page itself, drawn right of the sidebar. */
  children?: ReactNode;
  /** The rail item drawn as selected (icon filled). Defaults to the page's. */
  selected?: RailItem;
  /** The active background. Defaults to resting on the selected item; scenes pass `glide()` to move it. */
  pill?: Pill;
  /** Sections pinned from More, under Inbox. */
  pinned?: readonly Pinned[];
  /** The whole rail, for a custom order or a reorder in motion. Overrides `pinned`; see railLayout() and mixRail(). */
  rail?: RailLayout;
  /** Target names (rail-<item>, rail-plus, rail-settings, avatar) under the pointer, held down, or keyboard focused. */
  hover?: string;
  pressed?: string;
  focus?: string;
  /** The rail control whose menu is open. */
  open?: 'more' | 'avatar';
  /** 0..1: how far the rail's alert total has gone quiet. Defaults to 1 while Inbox is selected. */
  inboxQuiet?: number;
  /** The second tier, if a scene swaps it on its own. Defaults to the page's. */
  sidebar?: ReactNode;
  /** Floating layers above the app: menus and dialogs. */
  overlay?: ReactNode;
  /** Whether the rail draws the logo. A scene hides it while the brand's butterfly flies in to become it. */
  logo?: boolean;
  style?: CSSProperties;
  className?: string;
};

/** State classes for a control, from the target names in hover, pressed and focus. */
export function states(name: string, s: { hover?: string; pressed?: string; focus?: string }) {
  return [s.hover === name && 'is-hover', s.pressed === name && 'is-pressed', s.focus === name && 'is-focus'];
}

/**
 * The redesigned app at 1440 × 900: the 80px icon rail, the 216px second tier
 * and the page. Appearance picks the theme, nav style and mode.
 */
export function AppShell({ appearance, page, children, selected, pill, pinned = [], rail, hover, pressed, focus, open, inboxQuiet, sidebar, overlay, logo = true, style, className }: AppShellProps) {
  const current = selected ?? railItemOf(page);
  const layout = rail ?? { rows: railRows(pinned), divider: 392 };
  const rows = layout.rows;
  const at = pill ?? pillAt(rows.find(r => r.id === current)?.y ?? 0);
  const s = { hover, pressed, focus };
  const quiet = inboxQuiet ?? (current === 'inbox' ? 1 : 0);
  return (
    <div
      className={className ? `spr-app ${className}` : 'spr-app'}
      data-mode={appearance.mode}
      data-nav={appearance.nav}
      data-color={appearance.color}
      style={style}
    >
      <nav className="spr-rail">
        {logo && <Logo className="spr-rail-logo" />}
        <span className="spr-rail-search"><Icon name="search" size={16} /></span>
        {/* Dividers first, so the pill glides over them. */}
        <span className="spr-rail-divider" style={{ top: layout.divider }} />
        <span className="spr-rail-divider" style={{ top: 820 }} />
        <span className="spr-rail-pill" style={{ transform: `translateY(${at.top}px)`, height: at.bottom - at.top }} />
        {rows.map(item => {
          const on = item.id === current;
          return (
            <span
              key={item.id}
              className={cx('spr-rail-item', on && 'is-active', item.id === 'more' && open === 'more' && 'is-open', ...states(`rail-${item.id}`, s))}
              style={item.appear < 1 ? { top: item.y, opacity: item.appear, transform: `scale(${0.9 + 0.1 * item.appear})` } : { top: item.y }}
              {...target(`rail-${item.id}`, 'pointingHand')}
            >
              <Icon name={on && item.active ? item.active : item.icon} size={item.size} />
              {item.id === 'inbox' && <span className="spr-rail-count" style={{ '--quiet': quiet } as CSSProperties}>20</span>}
            </span>
          );
        })}
        <span className={cx('spr-rail-knob', ...states('rail-settings', s))} {...target('rail-settings', 'pointingHand')}><Icon name="settings" size={15.42} /></span>
        <span className={cx('spr-rail-plus', ...states('rail-plus', s))} {...target('rail-plus', 'pointingHand')}><Icon name="plus" size={16} /></span>
        <span className={cx('spr-avatar', open === 'avatar' && 'is-open', ...states('avatar', s))} {...target('avatar', 'pointingHand')}>
          <img className="spr-avatar-glow" src={AVATAR} alt="" />
          <img className="spr-avatar-photo" src={AVATAR} alt="" />
          <span className="spr-avatar-dot" />
        </span>
      </nav>

      <aside className="spr-side">{sidebar ?? <Sidebar page={page} />}</aside>

      {children}

      <span className="spr-help">?</span>
      {overlay}
    </div>
  );
}

const AVATAR = new URL('./assets/clinician.avif', import.meta.url).href;

/* ---------- Second tier ---------- */

type NavRow = { label: string; icon: IconName; active?: boolean; count?: number; id?: string };

/** `week` is the calendar's, so its month marks the same today. */
export function Sidebar({ page, week = WEEK }: { page: Page; week?: Week }) {
  if (page === 'calendar') return <CalendarSidebar today={week.days[week.today]?.date} />;
  if (page === 'inbox') return <InboxSidebar />;
  return <ClientsSidebar recent={page === 'profile' ? RECENT.profile : RECENT.list} />;
}

function SideFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="spr-side-title">{title}</h2>
      <div className="spr-side-menu">{children}</div>
      <SideFooter />
    </>
  );
}

function Rows({ rows }: { rows: NavRow[] }) {
  return (
    <div className="spr-side-rows">
      {rows.map(row => (
        <span key={row.label} className={row.active ? 'spr-side-row is-active' : 'spr-side-row'} {...(row.id ? target(row.id) : {})}>
          <Icon name={row.icon} size={14} />
          <span className="spr-side-label">{row.label}</span>
          {row.count !== undefined && <span className="spr-count">{row.count}</span>}
        </span>
      ))}
    </div>
  );
}

function CalendarSidebar({ today }: { today?: number }) {
  return (
    <SideFrame title="Calendar">
      <Rows rows={[
        { label: 'Schedule', icon: 'sbSchedule', active: true },
        { label: 'Requests', icon: 'sbRequests' },
        { label: 'Waitlist', icon: 'sbWaitlist' },
        { label: 'Availability', icon: 'sbAvailability' },
      ]} />
      <MiniCalendar today={today} />
      <div className="spr-side-filters">
        {['Team members', 'Locations', 'More filters'].map(label => (
          <span key={label} className="spr-side-filter">{label}<Icon name="chevronSm" size={16} className="spr-chevron-down" /></span>
        ))}
      </div>
    </SideFrame>
  );
}

/** September 2026, Sunday first. */
const MONTH = [
  [30, 31, 1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10, 11, 12],
  [13, 14, 15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24, 25, 26],
  [27, 28, 29, 30, 1, 2, 3],
  [4, 5, 6, 7, 8, 9, 10],
];

/** The month with today selected: the first `today` from September 1st on. */
function MiniCalendar({ today }: { today?: number }) {
  const cells = MONTH.flat();
  const selected = today === undefined ? -1 : cells.indexOf(today, cells.indexOf(1));
  return (
    <div className="spr-month">
      <span className="spr-month-head">
        September
        <Icon name="chevronSm" size={16} />
        <Icon name="chevronSm" size={16} className="spr-flip" />
      </span>
      <span className="spr-month-row is-weekdays">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</span>
      {MONTH.map((row, w) => (
        <span key={w} className="spr-month-row">
          {row.map((day, d) => <span key={day} className={w * 7 + d === selected ? 'is-selected' : undefined}>{day}</span>)}
        </span>
      ))}
    </div>
  );
}

function InboxSidebar() {
  return (
    <SideFrame title="Inbox">
      <Rows rows={[{ label: 'Notifications', icon: 'sbBell', active: true, count: 15 }]} />
      <Group title="Communication" rows={[{ label: 'Messages', icon: 'sbMessages', count: 1 }, { label: 'Announcements', icon: 'sbAnnouncements' }]} />
      <Group title="Requests" rows={[{ label: 'Appointments', icon: 'sbAppointments', count: 2 }, { label: 'Inquiries', icon: 'sbInquiryCheck' }]} />
      <Group title="Alerts" rows={[{ label: 'Supervision', icon: 'sbSupervision', count: 2 }, { label: 'ePrescribe', icon: 'sbEprescribe', count: 2 }]} />
    </SideFrame>
  );
}

function Group({ title, rows }: { title: string; rows: NavRow[] }) {
  return (
    <div className="spr-side-group">
      <h3 className="spr-side-heading">{title}</h3>
      <Rows rows={rows} />
    </div>
  );
}

function ClientsSidebar({ recent }: { recent: readonly { name: string; phone: string }[] }) {
  return (
    <SideFrame title="Clients and contacts">
      <Rows rows={[
        { label: 'Active', icon: 'sbActive', active: true },
        { label: 'Inquiries', icon: 'sbInquiries' },
        { label: 'Prospective', icon: 'sbProspective' },
        { label: 'Waitlisted', icon: 'sbWaitlisted' },
        { label: 'Inactive', icon: 'sbInactive' },
      ]} />
      <div className="spr-recent">
        <h3 className="spr-side-heading">Recently viewed</h3>
        {recent.map(person => (
          <span key={person.name} className="spr-recent-person">
            <span className="spr-recent-name">{person.name}</span>
            <span className="spr-recent-phone">{person.phone}</span>
          </span>
        ))}
      </div>
    </SideFrame>
  );
}

function SideFooter() {
  return (
    <div className="spr-side-foot">
      <span className="spr-income">
        <span className="spr-income-tile"><Icon name="income" size={14} /></span>
        <span className="spr-income-text"><span>Sep income</span><b>$400.00</b></span>
      </span>
      <span className="spr-refer-glow" />
      <span className="spr-refer">Refer &amp; get $100 credit</span>
    </div>
  );
}

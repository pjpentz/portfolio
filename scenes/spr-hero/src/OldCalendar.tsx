import type { CSSProperties, ReactNode } from 'react';
import { Icon as SpIcon, type IconName as SpIconName } from '@portfolio/ui-simplepractice';
import { Icon, type IconName } from '@portfolio/ui-simplepractice-redesign/hero';

/*
 SimplePractice's calendar as it shipped in April 2026, recreated from
 Patrick's screenshot in docs/context/projects/simplepractice-redesign/
 screenshots. The hero shows his real screenshot in light mode. This draws
 the same screen in dark, from the product's own color ramps in his MBC Figma,
 which flip in dark mode. Every color here is a ramp stop the screenshot
 matches exactly. Positions are measured from the screenshot at 1x.
 Scene-only: nothing else shows this screen.
*/

type Glyph = { set: 'sp'; name: SpIconName } | { set: 'redesign'; name: IconName };
const sp = (name: SpIconName): Glyph => ({ set: 'sp', name });
const rd = (name: IconName): Glyph => ({ set: 'redesign', name });

function Glyph({ glyph, size }: { glyph: Glyph; size: number }) {
  return glyph.set === 'sp' ? <SpIcon name={glyph.name} size={size} /> : <Icon name={glyph.name} size={size} />;
}

type NavRow = { label: string; glyph: Glyph; y: number; badge?: number; active?: boolean; chevron?: boolean };

/** Sidebar rows by their center y. */
const NAV: NavRow[] = [
  { label: 'Calendar', glyph: rd('calendar'), y: 91, active: true },
  { label: 'Clients', glyph: sp('people'), y: 131 },
  { label: 'Billing', glyph: sp('creditCard'), y: 171 },
  { label: 'Insurance', glyph: sp('verifiedUser'), y: 211 },
  { label: 'Analytics', glyph: sp('chart'), y: 251 },
  { label: 'Activity', glyph: sp('listExpanded'), y: 291 },
  { label: 'Supervision', glyph: rd('sbSupervision'), y: 331 },
  { label: 'Settings', glyph: sp('gear'), y: 371 },
  { label: 'Notifications', glyph: sp('bell'), y: 436, badge: 5 },
  { label: 'Tasks', glyph: rd('listCheck'), y: 476 },
  { label: 'Requests', glyph: rd('sbRequests'), y: 516 },
  { label: 'Inquiries', glyph: rd('sbInquiries'), y: 556, badge: 3 },
  { label: 'Marketing', glyph: rd('globe'), y: 621 },
  { label: 'Recently Viewed', glyph: sp('eye'), y: 682, chevron: true },
];
const DIVIDERS = [401, 587, 652];

const DAYS = [['Sun', 12], ['Mon', 13], ['Tue', 14], ['Wed', 15], ['Thu', 16], ['Fri', 17], ['Sat', 18]] as const;
const COLUMN = { left: 308, width: 156 };
const HOUR = { first: 8, top: 312, height: 64 };
const HOURS = ['8 am', '9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm'];

type Appointment = { day: number; at: number; time: string; name: string; status: 'show' | 'late' | 'cancelled'; video?: boolean };
/** The week as the screenshot shows it. `at` is the hour, as a decimal. */
const WEEK: Appointment[] = [
  { day: 2, at: 8.25, time: '8:15 AM', name: 'LW: J. D. A.', status: 'show' },
  { day: 4, at: 9.5, time: '9:30 AM', name: 'LW: T. C.', status: 'late', video: true },
  { day: 1, at: 10.5, time: '10:30 AM', name: 'SL: J. A.', status: 'late', video: true },
  { day: 3, at: 10.75, time: '10:45 AM', name: 'JP: L. L.', status: 'late', video: true },
  { day: 1, at: 11.75, time: '11:45 AM', name: 'LW: C. A', status: 'cancelled', video: true },
  { day: 5, at: 15.25, time: '3:15 PM', name: 'LW: J. D. A.', status: 'show' },
];

const at = (left: number, top: number, extra?: object) => ({ left, top, ...extra });

/**
 * `screenshot` is Patrick's screenshot itself: the wordmark is the rebrand's
 * and exists here only as those pixels, so the sidebar shows that crop of it,
 * inverted for dark.
 */
export function OldCalendar({ screenshot }: { screenshot: string }) {
  return (
    <div className="oc-app">
      <aside className="oc-side">
        <span className="oc-logo" style={{ backgroundImage: `url(${screenshot})` } as CSSProperties} />
        <span className="oc-collapse"><Icon name="chevronLeftSm" size={16} /><Icon name="chevronLeftSm" size={16} /></span>
        {NAV.map(row => (
          <span key={row.label} className={row.active ? 'oc-nav is-active' : 'oc-nav'} style={{ top: row.y - 18 }}>
            <span className="oc-nav-icon"><Glyph glyph={row.glyph} size={16} /></span>
            <span className="oc-nav-label">{row.label}</span>
            {row.badge !== undefined && <span className="oc-badge">{row.badge}</span>}
            {row.chevron && <span className="oc-nav-chevron"><Icon name="chevronRightSm" size={16} /></span>}
          </span>
        ))}
        {DIVIDERS.map(y => <span key={y} className="oc-divider" style={{ top: y }} />)}
      </aside>

      <header className="oc-top">
        <span className="oc-search" style={at(240, 10)}><Icon name="search" size={16} />Search clients</span>
        <span className="oc-income" style={at(866, 10)}>
          <SpIcon name="incomeTrend" size={22} />
          <span><span>Apr income</span><b>$0.00</b></span>
        </span>
        <span className="oc-round" style={at(1001, 10)}><SpIcon name="plus" size={16} /></span>
        <span className="oc-round" style={at(1053, 10)}><Icon name="sbAnnouncements" size={16} /></span>
        <span className="oc-pill oc-messages" style={at(1105, 10)}><SpIcon name="messages" size={16} />Messages</span>
        <span className="oc-top-divider" style={at(1237, 13)} />
        <span className="oc-pill oc-activate" style={at(1254, 10)}>Activate plan</span>
        <span className="oc-avatar" style={at(1379, 10)}>LW<i /></span>
      </header>

      <div className="oc-toolbar">
        <span className="oc-today" style={at(240, 81)}>Today</span>
        <span className="oc-arrow" style={at(314, 89)}><Icon name="chevronLeftSm" size={16} /></span>
        <span className="oc-arrow" style={at(342, 89)}><Icon name="chevronRightSm" size={16} /></span>
        <span className="oc-month" style={at(366, 81)}>Apr 2026</span>
        <span className="oc-segmented" style={at(655, 81)}>
          <span>Day</span><span className="is-selected">Week</span><span>Month</span>
        </span>
        <Chip x={851} y={81} width={150} pad={12}><span className="oc-status-dot" />Color:&nbsp;<b>Status</b><Caret /></Chip>
        <span className="oc-waitlist" style={at(1179, 81)}><Icon name="sbWaitlist" size={16} />Waitlist (5)</span>
        <span className="oc-privacy" style={at(1296, 81)}>Privacy on<i /><SpIcon name="gear" size={16} /></span>

        <Chip x={240} y={130} width={184}><Icon name="clinicians" size={14} /><b>All team members</b><Caret /></Chip>
        <Chip x={432} y={130} width={184}><Building /><b>All locations</b><Caret spread /></Chip>
        <Chip x={624} y={130} width={161} pad={16} gap={12}><SpIcon name="filter" size={16} /><b>More filters</b><Caret /></Chip>
        <Chip x={793} y={130} width={132} pad={13}><b>Hide cancels (1)</b></Chip>
      </div>

      <div className="oc-grid">
        {DAYS.map(([name, date], i) => (
          <span key={name} className="oc-day" style={at(COLUMN.left + i * COLUMN.width + 9, 186)}>{name} <b>{date}</b></span>
        ))}
        <span className="oc-allday" style={at(240, 216)}>All day<br />PT</span>
        <span className="oc-rule" style={at(240, 246, { width: 1160 })} />
        {Array.from({ length: 8 }, (_, i) => <span key={i} className="oc-column" style={at(COLUMN.left + i * COLUMN.width, 212)} />)}
        {HOURS.map((label, i) => (
          <span key={label} className="oc-hour-row">
            <span className="oc-hour-line" style={at(COLUMN.left, HOUR.top + i * HOUR.height)} />
            <span className="oc-hour" style={at(240, HOUR.top + i * HOUR.height - 8)}>{label}</span>
          </span>
        ))}
        <span className="oc-hour-line" style={at(COLUMN.left, HOUR.top - HOUR.height)} />
        {WEEK.map(appt => (
          <span
            key={appt.time + appt.day}
            className={`oc-event is-${appt.status}`}
            style={at(COLUMN.left + appt.day * COLUMN.width + 3, HOUR.top + (appt.at - HOUR.first) * HOUR.height + 4)}
          >
            <span>{appt.time}</span>
            <b>{appt.name}</b>
            {appt.video && <span className="oc-event-video"><Icon name="video" size={12} /></span>}
          </span>
        ))}
        <span className="oc-scroll" style={at(1402, 186)}><i /></span>
      </div>

      <span className="oc-help">?</span>
    </div>
  );
}

function Chip({ x, y, width, pad = 10, gap = 8, children }: { x: number; y: number; width: number; pad?: number; gap?: number; children: ReactNode }) {
  return <span className="oc-chip" style={{ left: x, top: y, width, paddingLeft: pad, paddingRight: pad, gap }}>{children}</span>;
}

function Caret({ spread }: { spread?: boolean }) {
  return <span className={spread ? 'oc-caret is-spread' : 'oc-caret'}><SpIcon name="caretDown" size={10} /></span>;
}

/** The locations filter's building. Neither product package has it, so it's drawn plainly. */
function Building() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path fill="currentColor" d="M3 1h8v12H8.5v-2.5h-3V13H3zM4.5 3v1.5H6V3zm3.5 0v1.5h1.5V3zM4.5 6v1.5H6V6zm3.5 0v1.5h1.5V6z" />
    </svg>
  );
}

import { useId, type ReactNode } from 'react';
import { target } from '@portfolio/demo-engine/react';
import { Icon } from './icons.tsx';
import { MASON } from './sample.ts';

export type ClientProfileProps = {
  /** The target under the pointer: profile-parent, profile-back or profile-new. */
  hover?: string;
  /**
   * 0..1: how far the lines have drawn in, left to right. The points are
   * there first. The lines sweep through them together and on into the dashed
   * projections to Today, as a charting library draws a chart on load.
   */
  chartIn?: number;
};

const GRID = [296.5, 332.5, 368.5, 404.5];
/** Where the lines' sweep starts and ends, in chart units: the first point's left edge, and Today with the dashes' round caps. */
const SWEEP = { from: 168, to: 512 };

/**
 * Mason's record, Overview tab: header, measures chart, history and the
 * right-hand summary. 1144 × 900, the Figma "Clients Profile Content Area".
 * Cursor targets: profile-parent (the "Active clients" crumb), profile-back,
 * profile-new.
 */
export function ClientProfile({ hover, chartIn = 1 }: ClientProfileProps) {
  // Each profile drawn on the page needs its own clip, so the sweep keeps a unique id.
  const clip = `spr-sweep-${useId().replace(/[^\w-]/g, '')}`;
  const drawing = chartIn < 1;
  return (
    <div className="spr-page spr-profile">
      <div className="spr-crumbs">
        <span className="spr-crumbs-back" {...target('profile-back')}><Icon name="back" size={7.5} /></span>
        <span className={hover === 'profile-parent' ? 'spr-crumbs-parent is-hover' : 'spr-crumbs-parent'} {...target('profile-parent', 'pointingHand')}>Active clients</span>
        <span className="spr-crumbs-slash">/</span>
        <span className="spr-crumbs-here">{MASON.firstName}’s profile</span>
      </div>

      <div className="spr-profile-head">
        <h1 className="spr-profile-name">{MASON.name}</h1>
        <div className="spr-profile-meta">
          <span className="spr-badge is-outline">{MASON.status}</span>
          <span className="spr-badge">{MASON.type}</span>
          <span className="spr-profile-divider" />
          <span>{MASON.born}</span>
        </div>
        <div className="spr-profile-actions">
          <span className="spr-button"><Icon name="pen" size={13} />Edit client</span>
          <span className="spr-button spr-button-primary" {...target('profile-new', 'pointingHand')}><Icon name="plusSm" size={14} />New</span>
        </div>
      </div>

      <div className="spr-segmented spr-profile-tabs">
        {MASON.tabs.map((tab, i) => <span key={tab} className={i === 0 ? 'is-selected' : undefined}>{tab}</span>)}
      </div>

      <h2 className="spr-profile-heading" style={{ top: 216 }}>Measures summary</h2>
      <div className="spr-card spr-measures-card" />
      <div className="spr-measures">
        {['High', '', 'Mid', '', 'Low'].map((label, i) => <span key={i} className="spr-chart-y" style={{ top: 288 + i * 36 }}>{label}</span>)}
        {MASON.axis.map(tick => <span key={tick.label} className="spr-chart-x" style={{ left: tick.x }}>{tick.label}</span>)}
        <svg className="spr-chart" viewBox="96 280 480 180" width="480" height="180" aria-hidden="true">
          {GRID.map(y => <line key={y} x1="132" x2="558" y1={y} y2={y} className="spr-chart-grid" />)}
          <line x1="132" x2="558" y1="440" y2="440" className="spr-chart-grid is-base" />
          {drawing && (
            <clipPath id={clip}>
              <rect x="96" y="260" width={Math.max(0, SWEEP.from - 96 + (SWEEP.to - SWEEP.from) * chartIn)} height="220" />
            </clipPath>
          )}
          {MASON.measures.map(measure => (
            <g key={measure.id} className={`spr-series is-${measure.color}`}>
              <g clipPath={drawing ? `url(#${clip})` : undefined}>
                <path d={measure.path} className="spr-series-line" />
                {'projection' in measure && <line x1="508.31" x2="454.97" y1={measure.projection} y2={measure.projection} className="spr-series-projection" />}
              </g>
              {measure.points.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="3" className="spr-series-point" />
              ))}
            </g>
          ))}
        </svg>
        <div className="spr-legend">
          <span className="spr-legend-title">Last assignments</span>
          {MASON.measures.map(measure => (
            <span key={measure.id} className={`spr-legend-item is-${measure.color}`}>
              <span className="spr-legend-name">{measure.name}</span>
              <span className="spr-legend-note">{measure.note}</span>
            </span>
          ))}
        </div>
      </div>

      <h2 className="spr-profile-heading" style={{ top: 532 }}>History</h2>
      <div className="spr-history-controls">
        <span className="spr-button"><Icon name="calendarSm" size={14} />All time<Icon name="caretDown" size={12} className="spr-caret" /></span>
        <span className="spr-button"><Icon name="filterSm" size={14} />All items<Icon name="caretDown" size={12} className="spr-caret" /></span>
        <span className="spr-segmented spr-view-toggle">
          <span className="is-selected"><Icon name="viewCards" size={12} /></span>
          <span><Icon name="viewList" size={12} className="spr-rotate" /></span>
        </span>
      </div>
      <div className="spr-history">
        <span className="spr-date-chip">{MASON.history.date}</span>
        <div className="spr-history-entries">
          {MASON.history.entries.map(entry => (
            <div key={entry.title} className={'small' in entry ? 'spr-entry is-small' : 'spr-entry'}>
              <span className="spr-entry-title">
                {entry.title}
                {'lock' in entry && <Icon name={'small' in entry ? 'lockOpenSm' : 'lockOpen'} size={'small' in entry ? 12 : 16} className="spr-entry-lock" />}
                {'time' in entry && <span className="spr-entry-time">{entry.time}</span>}
              </span>
              {entry.lines.map(line => <span key={line} className="spr-entry-line">{detail(line)}</span>)}
            </div>
          ))}
        </div>
      </div>

      <aside className="spr-summary">
        <Section title="Client billing" first>
          <Pair label="Client balance" value={<b className="spr-summary-big">$0</b>} caret />
          <Pair label={<>Unallocated<Icon name="question" size={12} className="spr-summary-help" /></>} value="$0" caret />
          <Pair label={<span className="spr-summary-link">Unpaid invoices (6)</span>} value="$0" />
          <span className="spr-summary-link">Appointment Status Report</span>
        </Section>
        <Section title="Client info">
          <Pair label={<>Phone <span className="spr-muted">(H)</span></>} value={MASON.phone} />
          <Pair label={<>Email <span className="spr-muted">(H)</span></>} value={MASON.email} />
          <Pair label="Partner" value={MASON.partner} caret />
          <Pair label="Dependent" value={MASON.dependent} caret />
          <span className="spr-summary-link">Edit info</span>
        </Section>
        <Section title="Upcoming appointments">
          <span className="spr-summary-stack"><span>Thu, Sep 10 at 9:00 am</span><span className="spr-summary-link">Schedule more</span></span>
        </Section>
        <Section title="Communication settings" last>
          <span className="spr-summary-stack"><span>Appointment reminders</span><span className="spr-muted">Voice and email</span><span className="spr-summary-link">Manage</span></span>
          <span className="spr-summary-stack"><span>Client Portal access</span><span className="spr-muted">Documents, scheduling, billing</span><span className="spr-summary-link">Manage</span></span>
        </Section>
      </aside>
    </div>
  );
}

function Section({ title, first, last, children }: { title: string; first?: boolean; last?: boolean; children: ReactNode }) {
  return (
    <section className={['spr-summary-section', first && 'is-first', last && 'is-last'].filter(Boolean).join(' ')}>
      <span className="spr-summary-toggle"><Icon name="collapse" size={12} /></span>
      <div className="spr-summary-body">
        <h3 className="spr-summary-title">{title}</h3>
        {children}
      </div>
    </section>
  );
}

function Pair({ label, value, caret }: { label: ReactNode; value: ReactNode; caret?: boolean }) {
  return (
    <span className="spr-pair">
      <span className="spr-pair-label">{label}</span>
      <span className="spr-pair-value">{value}{caret && <Icon name="caretDown" size={12} className="spr-caret" />}</span>
    </span>
  );
}

/** "Treatment Plan: [Show details]" → text with a link. */
function detail(line: string) {
  const match = /^(.*)\[(.+)\]$/.exec(line);
  return match ? <>{match[1]}<span className="spr-summary-link">{match[2]}</span></> : line;
}

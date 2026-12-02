import { cx, target } from '@portfolio/demo-engine/react';
import { Icon } from './icons.tsx';
import { slide, type Span } from './indicator.ts';
import type { ChartMoment, Client } from './types.ts';

const never = () => false;

export type ClientHeaderProps = {
  client: Client;
  moment: ChartMoment;
  /** The chart's header with Share, Upload and Message, or a record's with a back arrow. */
  variant?: 'chart' | 'record';
  hovered?: (target: string) => boolean;
  pressed?: (target: string) => boolean;
};

/**
 * The client's name, badge, birth date and next appointment, with the chart's
 * actions. Sits at the top of the page, right of the sidebar.
 *
 * Cursor targets: share, upload, message, back (record variant).
 */
export function ClientHeader({ client, moment, variant = 'chart', hovered = never, pressed = never }: ClientHeaderProps) {
  const button = (name: string, label: string) => (
    <span className={cx('sp-button', hovered(name) && 'is-hover', pressed(name) && 'is-pressed')} {...target(name, 'pointingHand')}>{label}</span>
  );
  return (
    <div className={cx('sp-client-header', variant === 'record' && 'is-record')}>
      <div className="sp-client-id">
        <span className="sp-client-name">
          {variant === 'record' && <span className={cx('sp-back', hovered('back') && 'is-hover')} {...target('back', 'pointingHand')}><Icon name="arrowLeft" size={16} /></span>}
          {client.name}
        </span>
        <span className="sp-client-meta">
          <span className="sp-badge">Client</span>
          <i />
          <span>{client.dob} ({client.age})</span>
          <i />
          <span>Next appt: <b className="sp-link-strong">{moment.nextAppointment}</b></span>
          <i />
          <b className="sp-link-strong">Edit</b>
        </span>
      </div>
      <div className="sp-client-actions">
        {variant === 'chart' && button('share', 'Share')}
        {variant === 'chart' && button('upload', 'Upload')}
        {button('message', 'Message')}
      </div>
    </div>
  );
}

type TabId = 'overview' | 'billing' | 'measures';
/** The tab row's left edge on the page, as shell.css places it. */
const TABS_LEFT = 252;

export type ClientTabsProps = {
  active: TabId;
  /** While switching: the tab being left, and how far the switch is, 0..1. */
  from?: TabId;
  progress?: number;
  /** Where each tab's label sits on the page, so the underline can slide between them. */
  spans?: Partial<Record<TabId, Span>>;
  hovered?: (target: string) => boolean;
};

/**
 * Overview, Billing and Measures, with Administrative Note at the right. On a
 * switch the underline slides from the old tab to the new one, easing its
 * position and width together, when `spans` says where the tabs are; without
 * them it moves at once.
 *
 * Cursor targets: tab:overview, tab:billing, tab:measures.
 */
export function ClientTabs({ active, from, progress = 1, spans = {}, hovered = never }: ClientTabsProps) {
  const switching = from !== undefined && from !== active && progress < 1;
  const start = from && spans[from];
  const end = spans[active];
  const line = switching && start && end ? slide(start, end, progress) : undefined;
  const tab = (id: TabId, label: string) => {
    const lit = switching ? (progress < 0.5 ? id === from : id === active) : id === active;
    return (
      <span key={id} className={cx('sp-tab', lit && 'is-active', hovered(`tab:${id}`) && !lit && 'is-hover')} {...target(`tab:${id}`, 'pointingHand')}>
        {label}
        {!line && id === active && <i className="sp-tab-line" />}
      </span>
    );
  };
  return (
    <div className="sp-tabs">
      {line && <i className="sp-tab-line is-sliding" style={{ left: line.x - TABS_LEFT, width: line.width }} />}
      {tab('overview', 'Overview')}
      {tab('billing', 'Billing')}
      {tab('measures', 'Measures')}
      <span className="sp-admin-note"><Icon name="plusGhost" />Administrative Note</span>
    </div>
  );
}

export type RightRailProps = { client: Client; moment: ChartMoment };

/**
 * The chart's right column: billing, client info, contacts and upcoming
 * appointments. Cards below the first screen are left out; no video scrolls to them.
 */
export function RightRail({ client, moment }: RightRailProps) {
  return (
    <div className="sp-rail">
      <section className="sp-card">
        <header>Client billing<Icon name="chevronUp" size={12} className="sp-card-toggle" /></header>
        <div className="sp-rail-row"><span>Client balance</span><span className="sp-amount">$0<Icon name="caretDown" size={10} /></span></div>
        <div className="sp-rail-row"><span>Unallocated <Icon name="questionCircle" size={12} className="sp-quiet-icon" /></span><span className="sp-amount">$0<Icon name="caretDown" size={10} /></span></div>
        <div className="sp-rail-row"><span className="sp-link">Unpaid invoices (0)</span><span className="sp-amount">$0<span className="sp-caret-space" /></span></div>
        <div className="sp-rail-small sp-link">Appointment Status Report</div>
        <span className="sp-split-button"><span>Make Payment</span><i /><span><Icon name="caretDown" size={10} /></span></span>
      </section>
      <section className="sp-card">
        <header>Client info<span className="sp-card-edit">Edit</span><Icon name="chevronUp" size={12} className="sp-card-toggle" /></header>
        <div className="sp-info"><span>Sex</span><span>{client.sex}</span></div>
        <div className="sp-info"><span>Phone</span><span><span className="sp-link">{client.phone}</span><span className="sp-info-note">Work<Icon name="phoneSlash" size={12} className="sp-wine" /><Icon name="messageSlash" size={12} className="sp-wine" /></span></span></div>
        <div className="sp-info"><span>Email</span><span><span className="sp-link">{client.email}</span><span className="sp-info-note">Work<Icon name="envelope" size={12} className="sp-mint" /></span></span></div>
        <div className="sp-info"><span>Addr.</span><span><span>{client.address[0]}</span><span>{client.address[1]}</span></span></div>
      </section>
      <section className="sp-card">
        <header>Contacts<span className="sp-card-edit">Edit</span><Icon name="chevronUp" size={12} className="sp-card-toggle" /></header>
        <div className="sp-rail-small"><span className="sp-link">{client.contact.name}</span>&nbsp; {client.contact.relation}</div>
        <div className="sp-info"><span>Phone</span><span><span className="sp-link">{client.contact.phone}</span><span className="sp-info-note">Work<Icon name="phone" size={12} className="sp-mint" /><Icon name="message" size={11} className="sp-mint" /></span></span></div>
        <div className="sp-info"><span>Email</span><span><span className="sp-link">{client.contact.email}</span><span className="sp-info-note">Work<Icon name="envelope" size={12} className="sp-mint" /></span></span></div>
      </section>
      <section className="sp-card">
        <header>Upcoming appointments<Icon name="chevronUp" size={12} className="sp-card-toggle" /></header>
        <div className="sp-rail-small"><span className="sp-link">{moment.nextAppointment}</span>&nbsp; {moment.nextAppointmentTime}</div>
      </section>
      {/* Only its top edge shows above the fold. */}
      <section className="sp-card">
        <header>Shared with client<Icon name="questionLarge" size={20} className="sp-quiet-icon" /><Icon name="chevronUp" size={12} className="sp-card-toggle" /></header>
        <div className="sp-shared-actions"><span>Show completed (3)</span><span>Share new</span></div>
      </section>
    </div>
  );
}

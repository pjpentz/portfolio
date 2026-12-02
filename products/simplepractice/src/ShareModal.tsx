import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { Icon } from './icons.tsx';
import { slide, type Span } from './indicator.ts';
import type { Client, ShareDocument, ShareLists } from './types.ts';

const never = () => false;
/** The step row's left edge on the page, as share.css places it. */
const STEPS_LEFT = 25;

/** The frequencies a measure can be shared on, as the share flow lists them. */
export const FREQUENCIES = ['Once', 'Before every appointment', 'Before every other appointment', 'Every 2 weeks', 'Every 4 weeks'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

/** The cursor target for a frequency option, such as option:before-every-appointment. */
export const optionTarget = (frequency: Frequency) => `option:${frequency.toLowerCase().replace(/\s+/g, '-')}`;

/** What a recurring frequency means for the client, under the select. */
const HELPERS: Partial<Record<Frequency, string>> = {
  'Before every appointment': 'Sends 24 hours before appointment',
  'Before every other appointment': 'Sends 24 hours before every other appointment',
};

export type ShareMeasure = {
  name: string;
  checked: boolean;
  frequency: Frequency;
  /** Since checking, 0..1: the tick draws and the frequency select fades in. */
  check?: number;
  /** 0..1: the row opens to show the frequency's helper line. */
  helper?: number;
  /** Keeps the row's hover while the clinician works in it, through the select and its menu. */
  active?: boolean;
};

export type ShareModalProps = {
  client: Client;
  lists: ShareLists;
  /** Jamie A. (1), Compose email (2) or Review (3). */
  step: 1 | 2 | 3;
  /** While moving between steps: the step being left, and how far the move is, 0..1. */
  fromStep?: 1 | 2 | 3;
  stepProgress?: number;
  /** Where each step's label sits on the page, so the underline can slide between them. */
  stepSpans?: Partial<Record<1 | 2 | 3, Span>>;
  /** Each measure's checkbox and frequency, by name. Unlisted measures are unchecked. */
  measures: Readonly<Record<string, Omit<ShareMeasure, 'name'>>>;
  /** How far the first step's list has scrolled, in pixels. */
  scroll?: number;
  /** The frequency menu: open under a measure's select, with the option the pointer is on. */
  menu?: { measure: string; highlighted?: Frequency };
  /** The select with keyboard focus, by measure name. */
  focusedSelect?: string;
  /** The review's first share date for recurring items. */
  firstShare: string;
  hovered?: (target: string) => boolean;
  pressed?: (target: string) => boolean;
  /** Placement, such as the transform that slides it up as it opens. */
  style?: CSSProperties;
};

/**
 * The share flow for one client, full screen over the chart: pick items on the
 * first step, see the email on the second, review and complete on the third.
 * Measures get a frequency when checked; recurring ones explain when they send.
 *
 * Cursor targets: closeShare, step:<1–3> (measured only, for the underline), row:<name>, check:<name> and label:<name> for every row,
 * frequency:<measure>, option:<frequency> (see optionTarget), cancel, back,
 * continue (the primary button on every step) and viewMessage.
 */
export function ShareModal({ client, lists, step, fromStep, stepProgress = 1, stepSpans = {}, measures, scroll = 0, menu, focusedSelect, firstShare, hovered = never, pressed = never, style }: ShareModalProps) {
  const primary = step === 1 ? 'Continue to email' : step === 2 ? 'Continue to review' : 'Complete';
  const recurring = Object.entries(measures).filter(([, m]) => m.checked && m.frequency !== 'Once');
  const moving = fromStep !== undefined && fromStep !== step && stepProgress < 1;
  const p = moving ? stepProgress : 1;
  const body = (n: 1 | 2 | 3) =>
    n === 1 ? <ChooseItems client={client} lists={lists} measures={measures} scroll={scroll} menu={menu} focusedSelect={focusedSelect} hovered={hovered} pressed={pressed} />
    : n === 2 ? <ComposeEmail client={client} />
    : <Review client={client} recurring={recurring} firstShare={firstShare} hovered={hovered} />;
  // The underline slides from step to step when stepSpans says where they are.
  const startSpan = moving && fromStep ? stepSpans[fromStep] : undefined;
  const endSpan = stepSpans[step];
  const sliding = startSpan && endSpan ? slide(startSpan, endSpan, p) : undefined;
  // Forward through the steps: the old page slides out left as the new one arrives from the right.
  const leaving = moving ? { opacity: Math.max(0, 1 - p / 0.45), transform: `translateX(${-16 * p}px)` } : undefined;
  const arriving = moving ? { opacity: Math.min(1, Math.max(0, (p - 0.2) / 0.8)), transform: `translateX(${16 * (1 - p)}px)` } : undefined;
  return (
    <div className="sp-share" style={style}>
      <div className="sp-share-head">
        <div className="sp-share-title">Share items for {client.name}</div>
        <span className={cx('sp-share-close', hovered('closeShare') && 'is-hover')} {...target('closeShare', 'pointingHand')}><Icon name="closeModal" size={20} /></span>
        <div className="sp-steps">
          {sliding && <b className="sp-step-line is-sliding" style={{ left: sliding.x - STEPS_LEFT, width: sliding.width }} />}
          {[client.shortName, 'Compose email', 'Review'].map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const lit = moving ? (p < 0.5 ? n === fromStep : n === step) : n === step;
            return (
              <span key={label} className={cx('sp-step', lit && 'is-active')} {...target(`step:${n}`)}>
                <i>{n}</i>{label}
                {!sliding && n === step && <b className="sp-step-line" />}
              </span>
            );
          })}
        </div>
      </div>

      <div className="sp-share-body">
        {moving && fromStep && <div className="sp-share-page" style={leaving}>{body(fromStep)}</div>}
        <div className="sp-share-page" style={arriving}>{body(step)}</div>
      </div>

      <div className="sp-share-foot">
        {step === 1
          ? <span className={cx('sp-button', hovered('cancel') && 'is-hover')} {...target('cancel', 'pointingHand')}>Cancel</span>
          : <span className={cx('sp-button', 'is-quiet', hovered('back') && 'is-hover')} {...target('back', 'pointingHand')}>Back to {client.firstName}</span>}
        <span className={cx('sp-button', 'is-primary', hovered('continue') && 'is-hover', pressed('continue') && 'is-pressed')} {...target('continue', 'pointingHand')}>{primary}</span>
      </div>
    </div>
  );
}

type ChooseItemsProps = Pick<ShareModalProps, 'client' | 'lists' | 'measures' | 'scroll' | 'menu' | 'focusedSelect'> & {
  hovered: (target: string) => boolean;
  pressed: (target: string) => boolean;
};

/** Step 1: everything that can be shared, with each measure's frequency. */
function ChooseItems({ client, lists, measures, scroll = 0, menu, focusedSelect, hovered, pressed }: ChooseItemsProps) {
  return (
    <div className="sp-share-scroll" style={{ transform: `translateY(${-scroll}px)` }}>
      <PortalBanner client={client} />
      <div className="sp-info-banner">{client.name}&nbsp;&nbsp;•&nbsp;&nbsp;{client.email}&nbsp;&nbsp;•&nbsp;&nbsp;{client.phone}</div>
      <ClientLine client={client}>{client.firstName}’s items</ClientLine>
      <div className="sp-share-lists">
        {lists.signed.length > 0 && <Section title="Your signed documents" columns={['Shared on', 'Status']} />}
        {lists.signed.map(doc => <DocumentRow key={doc.name} doc={doc} hovered={hovered} />)}
        <Section title="Consent Documents" columns={['Shared on', 'Status']} />
        {lists.consent.map(doc => <DocumentRow key={doc.name} doc={doc} hovered={hovered} />)}
        <Section title="Measures" frequency columns={['Last shared', 'Status']} />
        {lists.measures.map(name => (
          <MeasureRow key={name} name={name} state={measures[name]} menu={menu?.measure === name ? menu : undefined} focused={focusedSelect === name} hovered={hovered} pressed={pressed} />
        ))}
        <Section title="Questionnaires" columns={['Shared on', 'Status']} />
        {lists.questionnaires.map(doc => <DocumentRow key={doc.name} doc={doc} hovered={hovered} />)}
      </div>
    </div>
  );
}

/** Step 2: the email the client gets for recurring items. */
function ComposeEmail({ client }: { client: Client }) {
  return (
    <div className="sp-share-scroll">
      <ClientLine client={client}>{client.firstName}’s emails</ClientLine>
      <div className="sp-compose-label">For recurring items<Icon name="questionCircle" size={12} /></div>
      <div className="sp-compose-email">
        It’s time to fill out your questionnaires from Hitesh Solanki at Olive Branch Clinic. Sign in to complete them.
        <br /><br />
        {'{practice_client_portal_login_link}'}
      </div>
      <div className="sp-compose-note">This email template can be edited from <span className="sp-link">Client Portal Settings</span></div>
    </div>
  );
}

type ReviewProps = { client: Client; recurring: [string, Omit<ShareMeasure, 'name'>][]; firstShare: string; hovered: (target: string) => boolean };

/** Step 3: what will be shared, and when. */
function Review({ client, recurring, firstShare, hovered }: ReviewProps) {
  return (
    <div className="sp-share-scroll">
      <PortalBanner client={client} />
      <div className="sp-info-banner">
        {client.firstName} will receive an email directing them to your Client Portal after the items get shared
        <span className={cx('sp-view-message', hovered('viewMessage') && 'is-hover')} {...target('viewMessage', 'pointingHand')}>View message</span>
      </div>
      <ClientLine client={client} small><b>Sharing {recurring.length} item{recurring.length === 1 ? '' : 's'} with {client.firstName}</b></ClientLine>
      <div className="sp-review">
        <div className="sp-review-kind">Recurring</div>
        {recurring.map(([name, m]) => (
          <div key={name} className="sp-review-item">
            <Icon name="check" size={16} />
            <div>
              <div>{name}</div>
              <div className="sp-review-note">Share {m.frequency.toLowerCase()}</div>
              <div className="sp-review-note">First share: {firstShare}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PortalBanner({ client }: { client: Client }) {
  return <div className="sp-portal-banner"><Icon name="checkCircle" size={24} />{client.firstName} has Client Portal access and can view and complete any item shared.</div>;
}

function ClientLine({ client, small, children }: { client: Client; small?: boolean; children: ReactNode }) {
  return <div className={cx('sp-client-line', small && 'is-small')}><span className="sp-client-avatar">{client.initials}</span>{children}</div>;
}

function Section({ title, columns, frequency }: { title: string; columns: readonly [string, string]; frequency?: boolean }) {
  return (
    <div className="sp-share-section">
      <span>{title}</span>
      {frequency && <span className="sp-share-frequency-head">Frequency</span>}
      <span>{columns[0]}</span>
      <span>{columns[1]}</span>
    </div>
  );
}

/** `tick` draws the check mark in, 0..1. */
function Checkbox({ name, checked, disabled, tick = 1, hovered }: { name: string; checked?: boolean; disabled?: boolean; tick?: number; hovered: (target: string) => boolean }) {
  return (
    <span className={cx('sp-checkbox', checked && 'is-checked', disabled && 'is-disabled', hovered(`check:${name}`) && 'is-hover')} {...target(`check:${name}`, disabled ? undefined : 'pointingHand')}>
      {checked && (
        <svg width="16" height="16" viewBox="2 2.2 16 16" aria-hidden="true">
          <path d="M6 10.73L8.76 13.4L14 7" pathLength={1} strokeDasharray={tick < 1 ? 1 : undefined} strokeDashoffset={tick < 1 ? 1 - tick : undefined} />
        </svg>
      )}
    </span>
  );
}

function DocumentRow({ doc, hovered }: { doc: ShareDocument; hovered: (target: string) => boolean }) {
  return (
    <div className={cx('sp-share-row', hovered(`row:${doc.name}`) && 'is-hover')} {...target(`row:${doc.name}`)}>
      <Checkbox name={doc.name} checked={doc.signed} disabled={doc.signed} hovered={hovered} />
      <span className="sp-share-name" {...target(`label:${doc.name}`, doc.signed ? undefined : 'pointingHand')}>{doc.name}</span>
      <span className={cx('sp-share-date', doc.sharedOn === 'Not sent' && 'is-quiet')}>{doc.sharedOn}</span>
      <span className="sp-share-status">{doc.status}</span>
    </div>
  );
}

type MeasureRowProps = {
  name: string;
  state?: Omit<ShareMeasure, 'name'>;
  menu?: { highlighted?: Frequency };
  focused: boolean;
  hovered: (target: string) => boolean;
  pressed: (target: string) => boolean;
};

function MeasureRow({ name, state, menu, focused, hovered, pressed }: MeasureRowProps) {
  const checked = state?.checked ?? false;
  const frequency = state?.frequency ?? 'Once';
  const helper = checked ? HELPERS[frequency] : undefined;
  const open = helper ? (state?.helper ?? 1) : 0;
  const shown = checked ? (state?.check ?? 1) : 0;
  const select = `frequency:${name}`;
  return (
    <div
      className={cx('sp-share-row', 'is-measure', checked && 'is-checked', (hovered(`row:${name}`) || state?.active) && 'is-hover')}
      // Checking keeps the row's height; choosing a recurring frequency opens it for the helper line.
      style={open > 0 ? ({ '--open': open } as CSSProperties) : undefined}
      {...target(`row:${name}`)}
    >
      <Checkbox name={name} checked={checked} tick={shown} hovered={hovered} />
      <span className="sp-share-measure" {...target(`label:${name}`, 'pointingHand')}><span>{name}</span></span>
      <span className="sp-share-frequency">
        {checked ? (
          <>
            <span
              className={cx('sp-select', (focused || menu) && 'is-focused', hovered(select) && 'is-hover', pressed(select) && 'is-pressed')}
              style={shown < 1 ? { opacity: shown } : undefined}
              {...target(select, 'pointingHand')}
            >
              {frequency}<Icon name="selectCaret" size={20} />
            </span>
            {helper && open > 0 && <span className="sp-select-helper" style={open < 1 ? { opacity: open, transform: `translateY(${-4 * (1 - open)}px)` } : undefined}>{helper}<Icon name="questionCircle" size={12} /></span>}
          </>
        ) : <span className="sp-share-once">Once</span>}
        {menu && (
          <span className="sp-menu" data-layer="2" data-modal="" {...target('frequencyMenu')}>
            {FREQUENCIES.map(option => (
              <span key={option} className={cx('sp-menu-item', option === menu.highlighted && 'is-highlighted')} {...target(optionTarget(option), 'pointingHand')}>
                {option === frequency && <Icon name="menuCheck" size={12} />}
                {option}
              </span>
            ))}
          </span>
        )}
      </span>
      <span className="sp-share-date is-quiet">Not sent</span>
      <span className="sp-share-status" />
    </div>
  );
}

export type SavingDialogProps = {
  title: string;
  body: string;
  /** 0..1: the scrim fades and the card settles from 98% as it opens or closes. */
  opacity?: number;
};

/** The blocking dialog while the share is set up: a 40% black scrim and a centred card. */
export function SavingDialog({ title, body, opacity = 1 }: SavingDialogProps) {
  if (opacity <= 0) return null;
  const card = opacity < 1 ? { opacity, transform: `scale(${0.98 + 0.02 * opacity})` } : undefined;
  return (
    <>
      <div className="sp-scrim" style={opacity < 1 ? { opacity } : undefined} />
      <div className="sp-dialog" style={card}><div className="sp-dialog-title">{title}</div><p>{body}</p></div>
    </>
  );
}

export type ToastProps = {
  message: string;
  /** 0..1: the toast rises 8px into place and fades in; back to 0 as it closes. */
  enter?: number;
  hovered?: (target: string) => boolean;
};

/**
 * A success toast, centred at the bottom of the page: a card with a green edge,
 * a filled check, the message and a round close button. It rises 8px into place.
 *
 * Cursor target: toastClose.
 */
export function Toast({ message, enter = 1, hovered = never }: ToastProps) {
  if (enter <= 0) return null;
  return (
    <div className="sp-toast" data-layer="1" style={enter < 1 ? { opacity: enter, transform: `translateY(${8 * (1 - enter)}px)` } : undefined}>
      <Icon name="checkCircle" size={24} />
      <span>{message}</span>
      <span className={cx('sp-toast-close', hovered('toastClose') && 'is-hover')} {...target('toastClose', 'pointingHand')}><Icon name="toastClose" size={20} /></span>
    </div>
  );
}

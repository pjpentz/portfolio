import { target } from '@portfolio/demo-engine/react';
import { Icon, type IconName } from './icons.tsx';
import { NOTIFICATIONS, type Notification } from './sample.ts';

export type InboxProps = {
  /** The row the pointer is over, by id. */
  hover?: string;
};

/** Glyph widths as drawn in the Figma icon circles. */
const GLYPH_SIZE: Partial<Record<IconName, number>> = { envelope: 15.2, prescription: 13.6, calendarPlus: 14.4, invoice: 12, notesMedical: 16, calendarDay: 13.6, brain: 16 };

const PHOTOS = {
  jessica: new URL('./assets/jessica.avif', import.meta.url).href,
  dennis: new URL('./assets/dennis.avif', import.meta.url).href,
};

/**
 * Notifications: one centered column of grouped rows, unread ones tinted.
 * 1144 × 900, the Figma "Inbox Content Area".
 */
export function Inbox({ hover }: InboxProps) {
  return (
    <div className="spr-page spr-inbox">
      <div className="spr-inbox-head">
        <h1 className="spr-inbox-title">Notifications</h1>
        <div className="spr-inbox-filters">
          <span className="spr-button spr-button-quiet">All<Icon name="caretDown" size={12} className="spr-caret" /></span>
          <span className="spr-button spr-button-quiet">Sort by date<Icon name="caretDown" size={12} className="spr-caret" /></span>
          <span className="spr-inbox-mark">Mark all as read</span>
        </div>
      </div>
      <div className="spr-inbox-list">
        {NOTIFICATIONS.map(group => (
          <div key={group.section} className="spr-inbox-group">
            <h2 className="spr-inbox-section">{group.section}</h2>
            {group.items.map(item => <Row key={item.id} item={item} hover={hover === item.id} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({ item, hover }: { item: Notification; hover: boolean }) {
  const className = ['spr-note', item.unread && 'is-unread', hover && 'is-hover'].filter(Boolean).join(' ');
  return (
    <div className={className} {...target(`note-${item.id}`)}>
      <span className={'tint' in item.icon ? `spr-note-icon is-${item.icon.tint}` : 'spr-note-icon'}>
        {'tint' in item.icon
          ? <Icon name={item.icon.glyph} size={GLYPH_SIZE[item.icon.glyph] ?? 16} />
          : <img src={PHOTOS[item.icon.photo]} alt="" />}
        {item.badge && <Badge kind={item.badge} />}
      </span>
      <span className="spr-note-text">
        <span className="spr-note-title">{item.title}</span>
        <span className="spr-note-detail">{item.detail}</span>
      </span>
      {item.count === undefined
        ? <span className="spr-note-more"><Icon name="ellipsis" size={16} /></span>
        : <span className="spr-chip">{item.count}<Icon name="chevronDown" size={10} /></span>}
    </div>
  );
}

/** The small status disc on an icon's corner: an alert or an automation. */
function Badge({ kind }: { kind: 'alert' | 'automation' }) {
  return (
    <svg className={`spr-note-badge is-${kind}`} width="12.8" height="12.8" viewBox="0.8 0 12.8 12.8" aria-hidden="true">
      <circle cx="7.2" cy="6.4" r="6.4" className="spr-note-badge-disc" />
      {kind === 'alert'
        ? <path className="spr-note-badge-glyph" d="M7.2 3.2C7.5325 3.2 7.8 3.4675 7.8 3.8V6.6C7.8 6.9325 7.5325 7.2 7.2 7.2C6.8675 7.2 6.6 6.9325 6.6 6.6V3.8C6.6 3.4675 6.8675 3.2 7.2 3.2ZM6.4 8.8C6.4 8.58783 6.48429 8.38434 6.63431 8.23431C6.78434 8.08429 6.98783 8 7.2 8C7.41217 8 7.61566 8.08429 7.76569 8.23431C7.91571 8.38434 8 8.58783 8 8.8C8 9.01217 7.91571 9.21566 7.76569 9.36569C7.61566 9.51571 7.41217 9.6 7.2 9.6C6.98783 9.6 6.78434 9.51571 6.63431 9.36569C6.48429 9.21566 6.4 9.01217 6.4 8.8Z" />
        : <path className="spr-note-badge-glyph" d="M5.19844 6.40007L5.55469 3.55007C5.57969 3.35007 5.74969 3.20007 5.95219 3.20007H8.05969C8.24719 3.20007 8.39844 3.35132 8.39844 3.53882C8.39844 3.57882 8.39094 3.62007 8.37719 3.65757L7.79844 5.20007H9.53969C9.79219 5.20007 9.99844 5.40507 9.99844 5.65882C9.99844 5.75132 9.97094 5.84132 9.91844 5.91757L7.51594 9.43007C7.44219 9.53757 7.32094 9.60132 7.19219 9.60132H7.15594C6.95969 9.60132 6.79969 9.44132 6.79969 9.24507C6.79969 9.21632 6.80344 9.18757 6.81094 9.15882L7.39844 6.80007H5.59844C5.37719 6.80007 5.19844 6.62132 5.19844 6.40007Z" />}
    </svg>
  );
}

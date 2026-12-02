import type { CSSProperties } from 'react';
import { target } from '@portfolio/demo-engine/react';
import { ENTER_RISE } from './arrival.ts';
import { Icon } from './icons.tsx';
import { WEEK, type CalendarEvent, type Week } from './sample.ts';

export type CalendarProps = {
  /** The week shown. Defaults to the shared sample's. */
  week?: Week;
  /** The event the pointer is over, by id. */
  hover?: string;
  /**
   * How far each appointment has arrived, 0..1 over one rise, by event id.
   * The grid is already in place and each tile rises in on its own, so a
   * scene decides when each sets out. Tiles it leaves out have arrived.
   */
  arrive?: Readonly<Record<string, number>>;
};

/** Hour rows from 8 AM to 8 PM share 756px, as in the Figma frame. */
const ROW = 756 / 13;
const COLUMN = 1040 / 7;
const HOURS = ['8 AM', '9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM'];
/** A day's tiles start here, inside the grid. */
const tileLeft = (day: number) => 72.5 + day * COLUMN;
/** The page's left edge in the app (base.css) plus the grid's in the page (calendar.css). */
const GRID_X = 296 + 16;

/** Where a day's appointment tiles start, in pixels from the app's left edge. */
export const eventX = (day: number) => GRID_X + tileLeft(day);
/** An appointment tile's width (calendar.css). */
export const EVENT_WIDTH = 140;

/**
 * The week view right of the sidebar: toolbar, seven day columns and the
 * week's appointments. 1144 × 900, the Figma "Calendar Content Area".
 */
export function Calendar({ week = WEEK, hover, arrive }: CalendarProps) {
  const arriving = arrive !== undefined && week.events.some(event => (arrive[event.id] ?? 1) < 1);
  return (
    <div className="spr-page spr-calendar">
      <div className="spr-cal-toolbar">
        <div className="spr-cal-left">
          <span className="spr-button" {...target('calendar-today')}>Today</span>
          <span className="spr-cal-arrows">
            <Icon name="chevronLeft" size={14} />
            <Icon name="chevronRight" size={14} />
          </span>
          <span className="spr-cal-title">{week.month}</span>
        </div>
        <div className="spr-segmented spr-cal-views">
          <span>Day</span>
          <span className="is-selected">Week</span>
          <span>Month</span>
        </div>
        <span className="spr-button spr-button-quiet spr-cal-status">
          <span className="spr-color-wheel" />
          Status
          <Icon name="caretDown" size={12} className="spr-caret" />
        </span>
        <div className="spr-cal-right">
          <span className="spr-button"><Icon name="filter" size={12} />Filter</span>
          <span className="spr-icon-button"><Icon name="gear" size={14} /></span>
        </div>
      </div>

      <div className="spr-cal-grid">
        <div className="spr-cal-heads">
          {week.days.map((day, i) => (
            <span key={day.name} className={i === week.today ? 'spr-cal-head is-today' : 'spr-cal-head'} style={{ left: 72 + i * COLUMN, width: COLUMN }}>
              {day.name}<span className="spr-cal-date">{day.date}</span>
            </span>
          ))}
        </div>
        <span className="spr-cal-allday">All day</span>
        <div className="spr-cal-body">
          {HOURS.map((label, i) => (
            <span key={label} className="spr-cal-hour" style={{ top: 24 + i * ROW }}>{label}</span>
          ))}
          <div className="spr-cal-cells">
            {week.days.map((day, i) => <span key={day.name} className="spr-cal-column" style={{ left: i * COLUMN, width: COLUMN }} />)}
            {HOURS.map((label, i) => <span key={label} className="spr-cal-row" style={{ top: 24 + (i + 1) * ROW }} />)}
          </div>
          <div className={arriving ? 'spr-cal-events spr-cal-arriving' : 'spr-cal-events'}>
            {week.events.map(event => <Event key={event.id} event={event} arrive={arriving ? (arrive?.[event.id] ?? 1) : undefined} hover={hover === event.id} />)}
          </div>
          <span className="spr-cal-now" style={{ left: 72 + week.today * COLUMN, top: 24 + week.now * ROW, width: COLUMN - 4 }} />
        </div>
      </div>
    </div>
  );
}

function Event({ event, arrive, hover }: { event: CalendarEvent; arrive?: number; hover: boolean }) {
  // A tile carries its own --enter, so motion.css gives it one block's rise, and
  // its own --i of 0, so it never inherits the grid's place in a page arrival.
  const enter = arrive === undefined ? undefined : Math.min(1, Math.max(0, arrive)) * ENTER_RISE;
  const style = { left: tileLeft(event.day), top: 24 + (event.hour - 8) * ROW, '--enter': enter, '--i': enter === undefined ? undefined : 0 } as CSSProperties;
  return (
    <span className={`spr-event is-${event.status}${hover ? ' is-hover' : ''}`} style={style} {...target(`event-${event.id}`)}>
      <span className="spr-event-time">{event.time}</span>
      <span className="spr-event-label">{event.label}</span>
      <span className="spr-event-icons">
        {event.note && <Icon name="note" size={10} />}
        {event.video && <Icon name="video" size={12} />}
      </span>
    </span>
  );
}

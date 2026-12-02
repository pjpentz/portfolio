import { cx, target } from '@portfolio/demo-engine/react';
import { Icon } from './icons.tsx';
import type { ChartMoment, TimelineDay, TimelineItem } from './types.ts';

const never = () => false;

export type OverviewTabProps = {
  moment: ChartMoment;
  days: readonly TimelineDay[];
  hovered?: (target: string) => boolean;
};

/**
 * The chart's Overview tab: the chart-note editor, the timeline filters and the
 * client's timeline, newest first. The product's "no more items" line under a short
 * timeline is left out: the window always cut it off.
 *
 * Cursor targets: measure:<item id> for each measure's name in the timeline.
 */
export function OverviewTab({ moment, days, hovered = never }: OverviewTabProps) {
  return (
    <div className="sp-overview">
      <div className="sp-note">
        <div className="sp-note-field">
          <span className="sp-note-placeholder">Add chart note: Include notes from a call with a client or copy &amp; paste the contents of a document or email.</span>
          <span className="sp-editor-tools">
            <Icon name="bold" size={24} /><Icon name="italic" size={24} /><Icon name="bulletList" size={24} /><Icon name="numberedList" size={24} />
            <i />
            <Icon name="undo" size={24} /><Icon name="redo" size={24} />
          </span>
        </div>
        <div className="sp-note-row">
          <span className="sp-note-date"><span>{moment.today}</span><Icon name="calendarDay" size={22} /></span>
          <span className="sp-note-time"><span>{moment.now}</span><Icon name="clock" size={22} /></span>
          <span className="sp-add-note"><Icon name="plusSmall" size={16} />Add note</span>
        </div>
      </div>

      <div className="sp-history-bar">
        <span className="sp-filter"><Icon name="calendarSmall" size={12} />All time</span>
        <span className="sp-filter"><Icon name="filter" size={12} />All items</span>
        <span className="sp-view-toggle"><span className="is-active"><Icon name="listExpanded" size={12} /></span><span><Icon name="listCompact" size={12} /></span></span>
        <span className="sp-new-button">New<Icon name="caretDownSmall" size={12} /></span>
      </div>

      <div className="sp-timeline">
        {days.map(day => (
          <div key={day.date} className="sp-day">
            <span className="sp-day-date">{day.date}</span>
            <div className="sp-day-items">
              {day.items.map(item => <Entry key={item.id} item={item} hovered={hovered} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Entry({ item, hovered }: { item: TimelineItem; hovered: (target: string) => boolean }) {
  if (item.kind === 'diagnosis') {
    return (
      <div className="sp-entry">
        <div className="sp-entry-head"><b>Diagnosis and treatment plan</b><span className="sp-entry-time">{item.time}</span></div>
        <div>Diagnosis: {item.diagnosis}</div>
        <div>Treatment Plan: <b className="sp-link">Show Details</b></div>
      </div>
    );
  }
  if (item.kind === 'measure') {
    const name = `measure:${item.id}`;
    return (
      <div className="sp-entry">
        <div className="sp-entry-head"><b>Measure</b><span className="sp-entry-time">{item.time}</span></div>
        <div><b className={cx('sp-link', 'sp-measure-link', hovered(name) && 'is-hover')} {...target(name, 'pointingHand')}>{item.measure}</b></div>
      </div>
    );
  }
  return (
    <div className="sp-entry">
      <div className="sp-entry-head"><b>{item.title}</b>{item.locked && <Icon name="lockOpen" size={16} className="sp-quiet-icon" />}<span className="sp-entry-time">{item.time}</span></div>
      <div className="sp-entry-small"><b>CPT:</b> {item.cpt}</div>
      {item.progressNote && <div><b className="sp-link">+ Add progress note</b></div>}
    </div>
  );
}

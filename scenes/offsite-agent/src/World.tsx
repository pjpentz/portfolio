import { caretVisible } from '@portfolio/demo-engine';
import { cx, target, useDemo } from '@portfolio/demo-engine/react';
import { CHART_TITLE, FOLDER, PRACTICE, QUESTION, SESSION_TITLE, STEPS_SUMMARY } from './data.ts';
import { ArrowUpIcon, BankIcon, BooksIcon, CalendarIcon, CheckIcon, DocumentIcon, FolderGlyph, PayrollIcon, PlusIcon } from './icons.tsx';
import { COLUMN, COMPOSER, FOLDER_AT, HEADER, REST, SIDEBAR, WINDOW, WORLD } from './script.ts';
import { answerAt, chartAt, composerAt, folderAt, messageAt, nextAt, recordsAt, stepsAt, windowAt, working } from './state.ts';

/** The chart's plotting area, in px; values and months sit outside it. */
const PLOT = 64;

const RECORDS = [
  { label: 'Scheduling', Icon: CalendarIcon },
  { label: 'Books', Icon: BooksIcon },
  { label: 'Bank', Icon: BankIcon },
  { label: 'Payroll', Icon: PayrollIcon },
  { label: 'Documents', Icon: DocumentIcon },
] as const;

/**
 * A practice's records gather into one folder, then the Claude desktop app
 * opens it as a project and an owner asks about their business.
 */
export function World() {
  const { t, hovered, pressed, probing } = useDemo();
  const records = recordsAt(t);
  const folder = folderAt(t);
  const win = windowAt(t);
  const composer = composerAt(t);
  const message = messageAt(t);
  const steps = stepsAt(t);
  const answer = answerAt(t);
  const chart = chartAt(t);
  const next = nextAt(t);
  return (
    <div className="oa-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {/* Where the hidden cursor rests between loops, clear of every control. */}
      <span {...target('rest')} className="oa-rest" style={{ left: REST.x - 4, top: REST.y - 4 }} />
      {/* The records and their folder, before the app opens it. */}
      {folder.opacity > 0 ? (
        <div className="oa-folder" style={{ left: FOLDER_AT.x, top: FOLDER_AT.y, opacity: folder.opacity, transform: `translate(-50%, -50%) scale(${(folder.scale * (1 + 0.05 * folder.pulse)).toFixed(4)})` }}>
          <FolderGlyph />
          <span className="oa-folder-name">{PRACTICE}</span>
        </div>
      ) : null}
      {records.map((r, i) => {
        const rec = RECORDS[i];
        if (!rec || r.opacity <= 0) return null;
        return (
          <div key={rec.label} className="oa-record" style={{ opacity: r.opacity, transform: `translate(${r.at.x.toFixed(2)}px, ${r.at.y.toFixed(2)}px) translate(-50%, -50%) scale(${r.scale.toFixed(4)})` }}>
            <rec.Icon />
            <span>{rec.label}</span>
          </div>
        );
      })}

      {win.opacity > 0 ? (
        <div className="oa-window kit-window" style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height, opacity: win.opacity, transform: win.rise ? `translateY(${win.rise.toFixed(2)}px)` : undefined }}>
          <aside className="oa-side" style={{ width: SIDEBAR }}>
            <div className="oa-lights"><i /><i /><i /></div>
            <div className="oa-new"><PlusIcon />New session</div>
            <div className="oa-side-label">Projects</div>
            <div className="oa-project"><FolderGlyph small />{FOLDER}</div>
            <div className="oa-session">{message.shown ? SESSION_TITLE : 'New session'}</div>
          </aside>
          <main className="oa-main">
            <header className="oa-head" style={{ height: HEADER }}>
              <span className="oa-head-title">{FOLDER}</span>
              <span className="oa-head-tab">Code</span>
            </header>
            <div className="oa-transcript" style={{ left: COLUMN.x - WINDOW.x - SIDEBAR, width: COLUMN.width }}>
              {message.shown ? (
                <div className="oa-bubble" style={{ opacity: message.opacity, transform: `translateY(${message.rise.toFixed(2)}px)` }}>{QUESTION}</div>
              ) : null}
              {steps.folded ? (
                <div className="oa-steps">
                  <div className="oa-step"><span className="oa-step-dot oa-done"><CheckIcon /></span><span>{STEPS_SUMMARY}</span></div>
                </div>
              ) : steps.steps.some(s => s.shown) ? (
                <div className="oa-steps">
                  {steps.steps.filter(s => s.shown).map(s => (
                    <div key={s.what} className="oa-step" style={{ opacity: s.opacity }}>
                      <span className={cx('oa-step-dot', s.done && 'oa-done')}>{s.done ? <CheckIcon /> : null}</span>
                      <span className="oa-step-verb">{s.verb}</span>
                      <code>{s.what}</code>
                    </div>
                  ))}
                </div>
              ) : null}
              {answer.started && !probing ? (
                <div {...target('answerText')} className="oa-answer">
                  <p className="oa-headline">{answer.headline}</p>
                  <div className="oa-shows">What the records show</div>
                  <ul className="oa-findings">
                    {answer.findings.map((f, i) => (f.text ? (
                      <li key={i}>
                        {f.text}
                        {f.sources.map(s => <span key={s} className="oa-source">{s}</span>)}
                      </li>
                    ) : null))}
                  </ul>
                  {chart.shown ? (
                    <div className="oa-chart" style={{ opacity: chart.opacity }}>
                      <div className="oa-chart-title">{CHART_TITLE}</div>
                      <div className="oa-bars">
                        {chart.bars.map(b => (
                          <div key={b.month} className="oa-bar">
                            {/* Every bar measures from the same plotting area; the value sits just above its bar. */}
                            <i style={{ height: (b.value / chart.max) * PLOT, transform: `scaleY(${(b.share / (b.value / chart.max) || 0).toFixed(4)})` }} />
                            <span className="oa-bar-value" style={{ bottom: 2, transform: `translateY(${(-b.share * PLOT).toFixed(2)}px)`, opacity: b.share > 0.02 ? 1 : 0 }}>{b.value}</span>
                            <span className="oa-bar-month">{b.month}</span>
                          </div>
                        ))}
                      </div>
                      <span className="oa-source oa-chart-source">appointments · claims</span>
                    </div>
                  ) : null}
                  {next.text ? <p {...target('nextText')} className="oa-next">{next.text}</p> : null}
                </div>
              ) : null}
            </div>
            <div className="oa-composer-wrap" style={{ left: COLUMN.x - WINDOW.x - SIDEBAR, width: COLUMN.width, bottom: COMPOSER.bottom }}>
              <div {...target('composer', 'iBeam')} className={cx('oa-composer', composer.focused && 'oa-focused')} style={{ minHeight: COMPOSER.height }}>
                <span className={cx('oa-input', !composer.text && 'oa-placeholder')}>
                  {composer.text || 'Ask about this project…'}
                  {composer.focused && caretVisible(t, composer.caretSince) ? <i className="oa-caret" /> : null}
                </span>
                <span className="oa-composer-row">
                  <span className="oa-model">Opus 5.5</span>
                  <span {...target('send', 'pointingHand')} className={cx('oa-send', !composer.text && !working(t) && 'oa-idle', hovered('send') && 'oa-hover', pressed('send') && 'oa-pressed')}>{working(t) ? <i className="oa-stop" /> : <ArrowUpIcon />}</span>
                </span>
              </div>
            </div>
          </main>
        </div>
      ) : null}
    </div>
  );
}


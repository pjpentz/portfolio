import { cx, target, useDemo } from '@portfolio/demo-engine/react';
import { Answer, ClaudeWindow, ToolSteps, UserMessage } from '@portfolio/demo-kit';
import { BANK, CLAIMS, FOLDER, LABEL, PRACTICE, QUESTION, ROWS, SESSION, STEPS_FOLDED } from './data.ts';
import { CLAUDE, FINDER, FINDER_BAR, FINDER_HEAD, QUICK_LOOK, REST, ROW, WORLD } from './script.ts';
import { answerAt, chartAt, composerAt, messageAt, nextAt, quickLookAt, selectedRow, stepsAt, windowsAt } from './state.ts';

/** Plaza Bridge's records in Finder and Quick Look, then the folder open as a project in Claude. */
export function World() {
  const { t, hovered, pressed, probing } = useDemo();
  const win = windowsAt(t);
  const selected = selectedRow(t);
  const ql = quickLookAt(t);
  const composer = composerAt(t);
  const message = messageAt(t);
  const steps = stepsAt(t);
  const answer = answerAt(t);
  const chart = chartAt(t);
  const next = nextAt(t);
  const table = ql?.file === 'bank' ? BANK : CLAIMS;
  return (
    <div className="op-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <span {...target('rest')} className="op-rest" style={{ left: REST.x - 4, top: REST.y - 4 }} />

      {win.finder > 0 ? (
        <div className="op-finder kit-window" style={{ left: FINDER.x, top: FINDER.y, width: FINDER.width, height: FINDER.height, opacity: win.finder }}>
          <div className="op-finder-bar" style={{ height: FINDER_BAR }}>
            <span className="op-lights"><i /><i /><i /></span>
            <span className="op-finder-title">{FOLDER}</span>
          </div>
          <div className="op-finder-head" style={{ height: FINDER_HEAD }}><span>Name</span><span>Size</span></div>
          {ROWS.map(row => (
            <div
              key={row.name} {...(row.id ? target(`row:${row.id}`) : {})}
              className={cx('op-row', row.depth === 1 && 'op-child', row.id && row.id === selected && 'op-selected')}
              style={{ height: ROW }}
            >
              <span className="op-name">
                {row.folder ? <i className={cx('op-disclosure', row.folder === 'open' && 'op-open')} /> : null}
                <i className={row.folder ? 'op-folder' : 'op-doc'} />
                {row.name}
              </span>
              <span className="op-size">{row.size ?? '--'}</span>
            </div>
          ))}
        </div>
      ) : null}

      {ql && !probing ? (
        <div className="op-ql" data-layer="1" style={{ left: QUICK_LOOK.x, top: QUICK_LOOK.y, width: QUICK_LOOK.width, height: QUICK_LOOK.height, opacity: Math.min(1, ql.open * 1.5), transform: `scale(${(0.96 + 0.04 * ql.open).toFixed(4)})` }}>
          <div className="op-ql-bar"><span className="op-ql-title">{table.file}</span><span className="op-ql-meta">{table.meta}</span></div>
          <table className="op-table">
            <thead><tr>{table.columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {table.rows.map(row => (
                <tr key={row.join()} className={cx(table.strong(row) && 'op-strong')}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {win.claude > 0 || probing ? (
        <ClaudeWindow
          width={CLAUDE.width} height={CLAUDE.height}
          style={{ left: CLAUDE.x, top: CLAUDE.y, opacity: probing ? 1 : win.claude, transform: win.claudeRise ? `translateY(${win.claudeRise.toFixed(2)}px)` : undefined }}
          projects={[{ name: FOLDER, open: true, sessions: [message.shown ? SESSION : 'New session'] }]}
          session={message.shown ? SESSION : 'New session'}
          title={message.shown ? SESSION : PRACTICE}
          composer={{ ...composer, sendHovered: hovered('send'), sendPressed: pressed('send') }}
          model="Opus 5.5"
          person="Patrick"
        >
          {message.shown ? <UserMessage style={{ opacity: message.opacity, transform: `translateY(${message.rise.toFixed(2)}px)` }}>{QUESTION}</UserMessage> : null}
          {steps.shown ? <ToolSteps steps={steps.steps.filter(s => s.shown)} folded={steps.folded ? STEPS_FOLDED : undefined} /> : null}
          {answer.started && !probing ? (
            <div {...target('answerText')}>
              <Answer headline={answer.headline} label={LABEL} findings={answer.findings} chart={chart.shown ? chart.chart : undefined} chartOpacity={chart.opacity} />
            </div>
          ) : null}
          {next ? <p {...target('nextText')} className="op-next">{next}</p> : null}
        </ClaudeWindow>
      ) : null}
    </div>
  );
}

import type { ReactNode } from 'react';
import { cx, target, useDemo } from '@portfolio/demo-engine/react';
import { Answer, ClaudeWindow, ToolSteps, UserMessage } from '@portfolio/demo-kit';
import { CLAIMS, CUMULATIVE, INCOME_GOAL, INSIGHT_PAGES, MONTHLY_GOAL, PRACTICE, QUESTION, REPORT_SECTIONS, STEPS_FOLDED, UNPAID } from './data.ts';
import { CLAUDE, COLUMN, PANE, REST, VIEWER_SIDE, WORLD } from './script.ts';
import { chatAt, composerAt, viewerAt, type Page } from './state.ts';

/**
 * The Claude desktop app, its sidebar hidden, with the chat on the left and
 * the simulator's viewer for Plaza Bridge open in the preview pane: the owner
 * looks through the reports, then asks Claude about them.
 */
export function World() {
  const { t, hovered, pressed } = useDemo();
  const page = viewerAt(t);
  const chat = chatAt(t);
  const composer = composerAt(t);
  return (
    <div className="orv-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {/* Where the hand rests after sending and between loops, clear of every control. */}
      <span {...target('rest')} className="orv-rest" style={{ left: REST.x - 4, top: REST.y - 4 }} />
      <ClaudeWindow
        width={CLAUDE.width} height={CLAUDE.height} style={{ left: CLAUDE.x, top: CLAUDE.y }}
        sidebar={false}
        projects={[]}
        // Claude names the session once the first message is sent.
        title={chat.message ? 'Busy but behind' : undefined}
        column={COLUMN}
        composer={{ ...composer, sendHovered: hovered('send'), sendPressed: pressed('send') }}
        model="Opus 5.5"
        person="Patrick"
        pane={{
          title: 'plaza-bridge-counseling/viewer.html',
          width: PANE,
          content: <Viewer page={page} hovered={hovered} pressed={pressed} />,
        }}
      >
        <div className="orv-chat">
          {chat.message ? <UserMessage style={{ opacity: chat.message.opacity, transform: `translateY(${chat.message.rise.toFixed(2)}px)` }}>{QUESTION}</UserMessage> : null}
          {chat.steps ? <ToolSteps steps={[]} folded={STEPS_FOLDED} style={{ opacity: chat.steps }} /> : null}
          {chat.answer ? <div {...target('answerText')}><Answer {...chat.answer} /></div> : null}
        </div>
      </ClaudeWindow>
    </div>
  );
}

type Pointer = { hovered: (name: string) => boolean; pressed: (name: string) => boolean };

/** The simulator's viewer: every page reached from its sidebar, in three sections with small gray headers. Under Reports, Insurance is open. */
function Viewer({ page, hovered, pressed }: { page: Page } & Pointer) {
  const link = (label: string, name: string | null, current: boolean, sub = false) => (
    <span
      key={label}
      {...(name ? target(name, 'pointingHand') : {})}
      className={cx('orv-nav', sub && 'orv-nav-sub', current && 'orv-current', name && hovered(name) && 'orv-hover', name && pressed(name) && 'orv-press')}
    >
      {label}
    </span>
  );
  const reportName: Record<string, string> = { 'Outstanding claims': 'nav:outstanding-claims', 'Unpaid insurance appointments': 'nav:unpaid-insurance' };
  return (
    <div className="orv-viewer">
      <aside className="orv-side" style={{ width: VIEWER_SIDE }}>
        <div className="orv-practice">{PRACTICE}</div>
        <div className="orv-side-label">Insights</div>
        {INSIGHT_PAGES.map(p => link(p, p === 'Financial performance' ? 'nav:financial' : null, page === 'financial' && p === 'Financial performance'))}
        <div className="orv-side-label">Reports</div>
        {REPORT_SECTIONS.map(section => {
          const open = section.title === 'Insurance';
          return (
            <div key={section.title} className="orv-group">
              <span className={cx('orv-nav orv-group-head', open && 'orv-open')}>
                <Chevron open={open} />{section.title}
              </span>
              {open ? section.reports.map(r => link(r, reportName[r] ?? null, (page === 'claims' && r === 'Outstanding claims') || (page === 'unpaid' && r === 'Unpaid insurance appointments'), true)) : null}
            </div>
          );
        })}
        <div className="orv-side-label">Other records</div>
        {link('Bank', null, false)}
        {link('Books', null, false)}
        {link('Payroll', null, false)}
      </aside>
      <main className="orv-main">
        <div className="orv-page">
          {page === 'financial' ? <Financial /> : null}
          {page === 'claims' ? <Claims /> : null}
          {page === 'unpaid' ? <Unpaid /> : null}
        </div>
      </main>
    </div>
  );
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg className="orv-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={open ? 'm6 9 6 6 6-6' : 'm9 6 6 6-6 6'} />
  </svg>
);

function Head({ title, note, action }: { title: string; note: string; action?: ReactNode }) {
  return (
    <header className="orv-head">
      <div className="orv-head-row"><h1>{title}</h1>{action}</div>
      <p>{note}</p>
    </header>
  );
}

function Key({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className="orv-key"><i className={`orv-key-${tone}`} />{children}</span>;
}

const money = (n: number, cents = true) => `$${n.toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;

/* --------------------------------------------------- Financial performance */

function Financial() {
  const last = CUMULATIVE[CUMULATIVE.length - 1];
  return (
    <>
      <Head title="Financial performance" note="Updates overnight" action={<span className="orv-blue-link">Metric guide</span>} />
      <section className="orv-block">
        <h2>Highlights</h2>
        <div className="orv-card orv-highlight">
          <span className="orv-tag">Goal</span>
          <span className="orv-highlight-text">Income is <b>{money(INCOME_GOAL.behind, false)}</b> behind expected pace ({money(INCOME_GOAL.pace, false)}) for your monthly goal</span>
        </div>
      </section>
      <section className="orv-block">
        <h2>Deep dive</h2>
        <div className="orv-picks">
          <span className="orv-pick">Show me:<span className="orv-select">Cumulative income</span></span>
          <span className="orv-pick">From:<span className="orv-select">Last quarter</span></span>
        </div>
        <div className="orv-card orv-income">
          <span className="orv-income-label">Cumulative income</span>
          <span className="orv-income-value">{money(Math.round(last?.income ?? 0), false)}</span>
          <IncomeChart />
          <div className="orv-legend"><Key tone="blue">Cumulative income</Key><Key tone="pace">Goal pace</Key></div>
        </div>
        <div className="orv-card orv-data">
          <div className="orv-data-head"><span>Data</span><span className="orv-select">Export</span></div>
          <table className="orv-table orv-weeks">
            <thead><tr><th>Week</th><th>Cumulative income</th><th>Goal pace</th><th>Monthly goal</th></tr></thead>
            <tbody>
              {CUMULATIVE.slice(0, 4).map(w => <tr key={w.week}><td>{w.week}</td><td>{money(w.income)}</td><td>{money(w.pace)}</td><td>{money(MONTHLY_GOAL)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/** Cumulative income by week against the goal pace, on the real page's frame: dollar gridlines, a dot each week. */
function IncomeChart() {
  const W = 560, H = 150, L = 44, MAX = 140000;
  const x = (i: number) => L + 12 + (i / (CUMULATIVE.length - 1)) * (W - L - 24);
  const y = (v: number) => H - (v / MAX) * H;
  return (
    <svg className="orv-income-svg" viewBox={`0 -8 ${W} ${H + 32}`} aria-hidden="true">
      {[0, 40000, 80000, 120000].map(v => (
        <g key={v}>
          <line className="orv-grid" x1={L} x2={W} y1={y(v)} y2={y(v)} />
          <text className="orv-axis-text" x={L - 8} y={y(v) + 4} textAnchor="end">{v ? `$${v / 1000}K` : '$0'}</text>
        </g>
      ))}
      <polyline className="orv-pace" points={CUMULATIVE.map((w, i) => `${x(i).toFixed(1)},${y(w.pace).toFixed(1)}`).join(' ')} />
      <polyline className="orv-line" points={CUMULATIVE.map((w, i) => `${x(i).toFixed(1)},${y(w.income).toFixed(1)}`).join(' ')} />
      {CUMULATIVE.map((w, i) => <circle key={w.week} className="orv-dot" cx={x(i)} cy={y(w.income)} r={3} />)}
      {CUMULATIVE.map((w, i) => (i % 2 === 0 ? <text key={w.week} className="orv-axis-text" x={x(i)} y={H + 20} textAnchor="middle">{w.short}</text> : null))}
    </svg>
  );
}

/* ---------------------------------------------------------------- Reports */

function Claims() {
  const sum = (k: 'unbilled' | 'charges' | 'due30' | 'due60' | 'balance') => CLAIMS.reduce((n, c) => n + c[k], 0);
  return (
    <>
      <Head title="Outstanding claims" note="By insurance payer, as of November 15, 2026." />
      <table className="orv-table">
        <thead>
          <tr><th>Insurance payer</th><th>Unbilled</th><th>Total charges</th><th>Due 30 days</th><th>Due 60 days</th><th>Balance due</th></tr>
        </thead>
        <tbody>
          <tr className="orv-total">
            <td>Total</td><td>{money(sum('unbilled'))}</td><td>{money(sum('charges'))}</td><td>{money(sum('due30'))}</td><td>{money(sum('due60'))}</td><td>{money(sum('balance'))}</td>
          </tr>
          {CLAIMS.map(c => (
            <tr key={c.payer}>
              <td>{c.payer}</td><td>{money(c.unbilled)}</td><td>{money(c.charges)}</td><td>{money(c.due30)}</td><td>{money(c.due60)}</td><td>{money(c.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Unpaid() {
  return (
    <>
      <Head title="Unpaid insurance appointments" note="Sessions insurance hasn't paid for, oldest first." />
      <div className="orv-controls">
        <span className="orv-select">{UNPAID.range}</span>
        <span className="orv-select">All clinicians</span>
      </div>
      <table className="orv-table orv-unpaid">
        <thead>
          <tr><th>Date</th><th>Client</th><th>Payer claim</th><th>Billed</th><th>Ins. billed</th><th>Ins. paid</th><th>Ins. balance</th></tr>
        </thead>
        <tbody>
          {UNPAID.rows.map((r, i) => (
            <tr key={i}>
              <td>{r.date}</td><td>{r.client}</td><td>Not filed</td><td>{money(r.billed)}</td><td>{money(r.insBilled)}</td><td>{money(0)}</td><td>{money(r.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="orv-pager">1–10 of {UNPAID.total}</p>
    </>
  );
}

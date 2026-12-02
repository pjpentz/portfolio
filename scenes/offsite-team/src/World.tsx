import type { Rect } from '@portfolio/demo-engine';
import { EXPLAINER, FORECAST_RECT, WORLD } from './script.ts';
import { FORECAST, TEMPERATURE } from './data.ts';

const place = (r: Rect) => ({ left: r.x, top: r.y, width: r.width, height: r.height });

/** Two of the pairs' pages side by side on the team's FigJam board, each in the frame FigJam gives a dropped-in screenshot. Still. */
export function World() {
  return (
    <div className="otb-world" style={{ width: WORLD.width, height: WORLD.height }}>
      {/* The team's FigJam canvas, running past the card on every side. */}
      <div className="otb-canvas" style={{ left: -400, top: -400, width: WORLD.width + 800, height: WORLD.height + 800 }} />
      <Forecast />
      <Explainer />
    </div>
  );
}

/** A pair's visual explainer, as Claude made it: a story in steps, this one about workload. */
function Explainer() {
  const t = TEMPERATURE;
  const LEFT = 132, RIGHT = 400, MIN = 8, MAX = 26;
  const x = (v: number) => LEFT + ((v - MIN) / (MAX - MIN)) * (RIGHT - LEFT);
  return (
    <div className="otb-frame" style={place(EXPLAINER)}>
    <div className="otb-window">
      <header className="otb-bar">{t.title}</header>
      <div className="otb-body">
        <div className="otb-steps">{[1, 1, 0.3, 0, 0, 0, 0].map((f, i) => <i key={i}><b style={{ width: `${f * 100}%` }} /></i>)}</div>
        <p className="otb-kicker"><span className="otb-hot">{t.tag}</span>{t.topic}</p>
        <h3 className="otb-headline">{t.headline}</h3>
        <p className="otb-sub">{t.sub}</p>
        <svg className="otb-dumbbell" viewBox="0 0 420 230" aria-hidden="true">
          {t.rows.map((r, i) => {
            const y = 20 + i * 44;
            return (
              <g key={r.who}>
                <text className={r.you ? 'otb-who otb-you' : 'otb-who'} x={0} y={y + 4}>{r.who}</text>
                <line className="otb-link" x1={x(r.before)} x2={x(r.after)} y1={y} y2={y} />
                <circle className="otb-before" cx={x(r.before)} cy={y} r={5} />
                <circle className={i < 2 ? 'otb-after otb-blue' : 'otb-after'} cx={x(r.after)} cy={y} r={5} />
                <text className="otb-val" x={x(r.after)} y={y - 9} textAnchor="middle">{r.after}</text>
                {r.before !== r.after ? <text className="otb-val otb-val-before" x={x(r.before)} y={y + 18} textAnchor="middle">{r.before}</text> : null}
              </g>
            );
          })}
        </svg>
        <div className="otb-foot">
          <p className="otb-legend"><i className="otb-dot-before" />2025<i className="otb-dot-after" />Since July 2026</p>
          <p className="otb-note">{t.note}</p>
        </div>
      </div>
    </div>
    </div>
  );
}

/** The pair with the cash problem: a forecast page they had the AI build. */
function Forecast() {
  const f = FORECAST;
  const W = 500, H = 150, L = 56, TOP = 60000, BOTTOM = -45000;
  const x = (i: number) => L + (i / (f.months.length - 1)) * (W - L - 8);
  const y = (v: number) => ((TOP - v) / (TOP - BOTTOM)) * H;
  const line = (vals: readonly number[]) => vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <div className="otb-frame" style={place(FORECAST_RECT)}>
    <div className="otb-window">
      <header className="otb-bar">forecast.html</header>
      <div className="otb-body">
        <h3 className="otb-title">{f.title}</h3>
        <p className="otb-sub">{f.range}</p>
        <p className="otb-answer">{f.answer}</p>
        <p className="otb-input">Owner draw per month <span>{f.draw}</span></p>
        <div className="otb-stats">
          {f.stats.map(s => (
            <div key={s.label} className="otb-stat">
              <b className={`otb-${s.tone}`}>{s.value}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        <p className="otb-chart-title">Cash in the bank, month end</p>
        <p className="otb-legend otb-legend-left"><i className="otb-sw-base" />Base<i className="otb-sw-down" />Downside<i className="otb-sw-up" />Upside</p>
        <svg className="otb-chart" viewBox={`0 -6 ${W} ${H + 28}`} aria-hidden="true">
          {[60000, 30000, 0, -30000].map(v => (
            <g key={v}>
              <line className={v === 0 ? 'otb-zero' : 'otb-grid'} x1={L} x2={W} y1={y(v)} y2={y(v)} />
              <text className="otb-axis" x={L - 8} y={y(v) + 4} textAnchor="end">{v === 0 ? '$0' : `${v < 0 ? '−' : ''}$${Math.abs(v / 1000)}k`}</text>
            </g>
          ))}
          <polyline className="otb-line otb-up" points={line(f.upside)} />
          <polyline className="otb-line otb-base" points={line(f.base)} />
          <polyline className="otb-line otb-down" points={line(f.downside)} />
          {f.months.map((m, i) => (i % 2 === 0 ? <text key={i} className="otb-axis" x={x(i)} y={H + 20} textAnchor="middle">{m}</text> : null))}
        </svg>
      </div>
    </div>
    </div>
  );
}

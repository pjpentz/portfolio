import type { CSSProperties } from 'react';
import { mix } from '@portfolio/demo-engine';
import { target, useDemo } from '@portfolio/demo-engine/react';
import { arcPath, ChartCard, ChartStats, CriteriaTable, GAUGE, RiskLevel, SCORE_CARD, ScoreCard, ScoreGauge, Subscales, Swap, swapAmounts } from '@portfolio/ui-simplepractice';
import { CARDS, CHART_WIDTH, chartHeight, OFFSTAGE, sizeOf } from './script.ts';
import { hubAt, libraryAt, type Flight, type Hub, type LibraryCard } from './state.ts';

export function World() {
  const demo = useDemo();
  const { t, script, probing } = demo;
  const hub = hubAt(script, t, demo);
  // The cursor only aims at C-SSRS's dots and the spot off the card, so measuring needs nothing else.
  if (probing) {
    return (
      <div className="mbc-world sp-float">
        {hub?.risk && <HubView hub={hub} />}
        <Offstage />
      </div>
    );
  }
  const library = libraryAt(script, t);
  return (
    <div className="mbc-world sp-float">
      {library.map(card => <LibraryCardView key={card.id} view={card} />)}
      {hub && <HubView hub={hub} />}
      <Offstage />
    </div>
  );
}

/** Where the cursor leaves to after the risk dots, off the card at every size. */
function Offstage() {
  return <i className="mbc-offstage" style={{ left: OFFSTAGE.x, top: OFFSTAGE.y }} {...target('offstage')} />;
}

const fade = (opacity: number): CSSProperties | undefined => (opacity < 1 ? { opacity: Math.max(0, opacity) } : undefined);

/** A library card at its own size, moved and scaled whole: a score card, or a trend chart in the frame the one card draws around it. */
function LibraryCardView({ view }: { view: LibraryCard }) {
  const card = CARDS[view.id];
  const { width, height } = sizeOf(card);
  const style: CSSProperties = {
    left: view.center.x - (width * view.scale) / 2,
    top: view.center.y - (height * view.scale) / 2,
    transform: view.scale !== 1 ? `scale(${view.scale})` : undefined,
    filter: view.blur > 0.05 ? `blur(${view.blur.toFixed(2)}px)` : undefined,
    ...fade(view.opacity),
  };
  if (card.kind === 'score') return <ScoreCard summary={card.summary} style={style} />;
  // Built like the one card's chart (see HubView), so the hand-off between them can't jump.
  return (
    <div className="sp-scorecard" style={{ width, height, borderRadius: 4, ...style }}>
      <div className="sp-scorecard-body" style={{ width, height }}>
        <ChartCard bare chart={card.chart} width={CHART_WIDTH} left={0} top={0} height={height} reveal={1} drawIn="wipe" />
      </div>
    </div>
  );
}

/** The one card as it becomes each measure in turn, and the gauge while it flies to the chart. */
function HubView({ hub }: { hub: Hub }) {
  const { frame } = hub;
  const width = frame.width;
  const height = frame.height;
  const centerX = (w: number) => (width - w) / 2;
  const chart = hub.chart;
  return (
    <>
      {/* A dot's tooltip hangs past the card's bottom edge, as a floating tooltip would. */}
      <div className="sp-scorecard mbc-hub" style={{ left: frame.x, top: frame.y, width, height, borderRadius: hub.radius, overflow: hub.risk?.hover?.some(amount => amount > 0) ? 'visible' : undefined }}>
        <div className="sp-scorecard-body" style={{ width, height }}>
          <Title title={hub.title} width={width} />
          {hub.risk && <RiskLevel {...hub.risk} style={{ left: centerX(316), top: SCORE_CARD.riskY, width: 316 }} />}
          {hub.seed && <i className="mbc-seed" style={{ left: hub.seed.at.x, top: hub.seed.at.y, width: hub.seed.size, height: hub.seed.size, background: hub.seed.color }} />}
          {hub.gauge && (
            <ScoreGauge
              {...hub.gauge}
              max={<Swap {...hub.gauge.max} />}
              label={<Swap {...hub.gauge.label} align="center" />}
              style={{ left: centerX(GAUGE.width), top: SCORE_CARD.gaugeY }}
            />
          )}
          {hub.subscales && <Subscales rows={hub.subscales} style={{ left: centerX(316), top: SCORE_CARD.moduleY, width: 316 }} />}
          {hub.criteria && <CriteriaTable {...hub.criteria} style={{ left: centerX(510), top: SCORE_CARD.moduleY, width: 510 }} />}
          {chart && (
            // Placed where it will rest, so nothing drifts while the frame settles around it.
            <ChartCard
              bare
              chart={chart.chart}
              width={CHART_WIDTH}
              left={centerX(CHART_WIDTH)}
              top={(height - chartHeight(chart.chart)) / 2}
              height={chartHeight(chart.chart)}
              reveal={chart.reveal}
              drawIn="wipe"
              ticks={chart.ticks}
              seriesOpacity={chart.seriesOpacity}
              parts={chart.parts}
              stats={<Swap from={<ChartStats chart={chart.stats.from} />} to={<ChartStats chart={chart.stats.to} />} p={chart.stats.p} column />}
            />
          )}
        </div>
      </div>
      {hub.flight && <FlightView flight={hub.flight} />}
    </>
  );
}

/**
 * The card's title. Score cards center it; charts set it at the left. Moving
 * between them slides its anchor, so each copy keeps its own alignment as the
 * old one leaves and the new one arrives.
 */
function Title({ title, width }: { title: Hub['title']; width: number }) {
  const left = mix(width / 2, SCORE_CARD.pad, title.anchor);
  const shift = -50 * (1 - title.anchor);
  const copy = (text: string, opacity: number, rise: number) => (
    <div key={text} className="mbc-title" style={{ left, transform: `translate(${shift}%, ${rise}px)`, ...fade(opacity) }}>{text}</div>
  );
  if (title.p >= 1 || title.from === title.to) return copy(title.to, 1, 0);
  if (title.p <= 0) return copy(title.from, 1, 0);
  const { out, in: arrive } = swapAmounts(title.p);
  return <>{copy(title.from, 1 - out, -8 * out)}{copy(title.to, arrive, 8 * (1 - arrive))}</>;
}

/** The gauge on its way to the badge: arc, track and number, in world coordinates. */
function FlightView({ flight }: { flight: Flight }) {
  const { center, radius, stroke, color, track, fill, number } = flight;
  const box = Math.ceil(radius + stroke + 8);
  const value = arcPath(box, box, radius, flight.from, flight.from - flight.sweep);
  return (
    <>
      <svg className="mbc-flight" width={box * 2} height={box * 2} style={{ left: center.x - box, top: center.y - box }} aria-hidden="true">
        {fill > 0 && <circle cx={box} cy={box} r={radius} className="mbc-flight-fill" opacity={fill} />}
        {track > 0 && <path d={arcPath(box, box, radius, GAUGE.from, GAUGE.from - GAUGE.sweep)} className="mbc-flight-track" strokeWidth={stroke} opacity={track} />}
        {track > 0 && <path d={value} className="mbc-flight-cut" strokeWidth={stroke + 8 * track} opacity={track} />}
        <path d={value} stroke={color} strokeWidth={stroke} className="mbc-flight-value" />
      </svg>
      <span
        className="mbc-flight-number"
        style={{
          left: number.at.x,
          top: number.at.y,
          transform: `translate(-50%, -50%) scale(${number.scale})`,
          fontWeight: number.bold ? 700 : 500,
          color: `color-mix(in srgb, var(--sp-lemon-900) ${(number.ink * 100).toFixed(1)}%, var(--sp-text-primary))`,
        }}
      >
        {Math.round(number.value)}
      </span>
    </>
  );
}

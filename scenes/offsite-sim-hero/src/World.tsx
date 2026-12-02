import { useDemo } from '@portfolio/demo-engine/react';
import { Answer, ClaudeWindow, ToolSteps, UserMessage } from '@portfolio/demo-kit';
import { PASSES } from './data.ts';
import { CLAUDE, WORLD } from './script.ts';
import { transcriptAt } from './state.ts';

/** The Claude desktop app alone on the card, reading one simulated practice after another. */
export function World() {
  const { t } = useDemo();
  const s = transcriptAt(t);
  return (
    <div className="osh-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <ClaudeWindow
        width={CLAUDE.width} height={CLAUDE.height} style={{ left: CLAUDE.x, top: CLAUDE.y }}
        projects={PASSES.map((p, i) => ({ name: p.folder, open: i === s.index, sessions: [p.session] }))}
        session={s.pass.session}
        title={s.pass.session}
        composer={{ text: '', placeholder: 'Reply to Claude…', focused: false, caret: false, working: s.message > 0 && s.fade === 1 && !(s.chart?.opacity === 1 || (!s.pass.chart && s.findings.every((f, i) => f.text.length === (s.pass.findings[i]?.text.length ?? 0)))) }}
        model="Opus 5.5"
        person="Patrick"
      >
        <div className="osh-turn" style={{ opacity: s.fade }}>
          {s.message > 0 ? <UserMessage style={{ opacity: s.message, transform: `translateY(${((1 - s.message) * 8).toFixed(2)}px)` }}>{s.pass.question}</UserMessage> : null}
          {s.steps > 0 ? <ToolSteps steps={[]} folded="Read 3 files, ran 2 queries" style={{ opacity: s.steps }} /> : null}
          {s.headline ? <Answer headline={s.headline} label="What the records show" findings={s.findings} chart={s.chart?.chart} chartOpacity={s.chart?.opacity ?? 1} /> : null}
        </div>
      </ClaudeWindow>
    </div>
  );
}

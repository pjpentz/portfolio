import { TerminalWindow } from '@portfolio/demo-kit';
import { exportLog } from '@portfolio/ui-maxdiff';
import { TERMINAL, WORLD } from './script.ts';

/** The export script in a Terminal window: `npm run export-data` and its output. */
export function World() {
  return (
    <div className="mdx-world" style={{ position: 'relative', width: WORLD.width, height: WORLD.height }}>
      <TerminalWindow title="max-diff-survey-tool — zsh" prompt="max-diff-survey-tool %" command="npm run export-data" output={exportLog} style={{ left: TERMINAL.x, top: TERMINAL.y, width: TERMINAL.width, height: TERMINAL.height }} />
    </div>
  );
}

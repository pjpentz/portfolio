import { Sheet } from '@portfolio/demo-kit';
import { answers } from '@portfolio/ui-maxdiff';
import { COLUMNS, FADE, ROWS as COUNT, SHEET, WORLD } from './script.ts';

const HEADER = ['Session ID', 'Block', 'Question #', 'Item 1', 'Item 2', 'Item 3', 'Item 4', 'Most Important', 'Least Important'];
const ROWS = [HEADER, ...answers.slice(0, COUNT - 1).map(a => [a.session, a.block, a.question, ...a.items, a.most, a.least])];

/** The raw export in a spreadsheet: one row per question answered. */
export function World() {
  return (
    <div className="mda-world" style={{ position: 'relative', width: WORLD.width, height: WORLD.height }}>
      <Sheet columns={COLUMNS} rows={ROWS} fade={FADE} style={{ left: SHEET.x, top: SHEET.y }} />
    </div>
  );
}

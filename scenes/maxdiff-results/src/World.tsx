import { Sheet } from '@portfolio/demo-kit';
import { results } from '@portfolio/ui-maxdiff';
import { COLUMNS, FILLED, ROWS as COUNT, SHEET, WORLD } from './script.ts';

const HEADER = ['Rank', 'Item', 'Most Count', 'Least Count', 'Net Score', 'Appearances', 'Utility Score'];
const FILLED_ROWS = [HEADER, ...results.map(r => [r.rank, r.item, r.most, r.least, r.net, r.appearances, r.utility])];
const ROWS = [...FILLED_ROWS, ...Array.from({ length: COUNT - FILLED }, () => HEADER.map(() => ''))];

/** The summary export in a spreadsheet: the 16 metrics, ranked. */
export function World() {
  return (
    <div className="mdr-world" style={{ position: 'relative', width: WORLD.width, height: WORLD.height }}>
      <Sheet columns={COLUMNS} rows={ROWS} style={{ left: SHEET.x, top: SHEET.y }} />
    </div>
  );
}

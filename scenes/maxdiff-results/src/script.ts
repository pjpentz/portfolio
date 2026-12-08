import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';
import type { SheetColumn } from '@portfolio/demo-kit';

// World units are real spreadsheet pixels at 100%: 13 px cells, 26 px rows.
// The summary export as a CSV opened in a spreadsheet, drawn still.
export const COLUMNS: readonly SheetColumn[] = [
  { width: 56 },  // Rank
  { width: 300 }, // Item
  { width: 96 },  // Most Count
  { width: 96 },  // Least Count
  { width: 90 },  // Net Score
  { width: 104 }, // Appearances
  { width: 104 }, // Utility Score
];
const GUTTER = 40;
const ROW = 26;
/** The header and 16 metrics, then four empty rows, as a spreadsheet shows them. */
export const FILLED = 17;
export const ROWS = 21;
export const SHEET: Rect = { x: 48, y: 48, width: GUTTER + COLUMNS.reduce((sum, c) => sum + c.width, 0), height: (ROWS + 1) * ROW };
export const WORLD = { width: SHEET.width + 96, height: SHEET.height + 96 };

/**
 * The summary export: all 16 metrics ranked by utility score, from 122
 * completed surveys (Patrick, December 8, 2026). A still; the timeline only
 * holds the frame.
 */
export const script = timeline().wait(1).build();
export const STATIC_TIME = 0.5;

/** The view's width: the answers sheet's, 1204 px, so both sheets show at the same size, about 74% on the card. */
const VIEW = 1204;
const MIDDLE = { x: SHEET.x + SHEET.width / 2, y: SHEET.y + SHEET.height / 2 };

export const shots: Shots = {
  // The whole sheet, smaller than true size and centred on the card, like the
  // answers sheet. Its four empty rows leave as much card above and below it as beside it.
  sheet: { rect: { x: MIDDLE.x - VIEW / 2, y: MIDDLE.y - (VIEW * 0.75) / 2, width: VIEW, height: VIEW * 0.75 } },
};

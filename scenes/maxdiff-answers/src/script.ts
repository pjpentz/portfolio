import { timeline, type Rect, type Shots } from '@portfolio/demo-engine';
import type { SheetColumn } from '@portfolio/demo-kit';

// World units are real spreadsheet pixels at 100%: 13 px cells, 26 px rows.
// The raw export as a CSV opened in a spreadsheet, drawn still.
// The four items shown sit in narrow columns that cut their names short, as
// a spreadsheet's default widths would, so the two picks keep their width.
export const COLUMNS: readonly SheetColumn[] = [
  { width: 72 },  // Session ID, cut off as the sheet cuts it
  { width: 48 },  // Block
  { width: 80 },  // Question #
  { width: 88 }, { width: 88 }, { width: 88 }, { width: 88 }, // Item 1 to 4
  { width: 210 }, // Most Important
  { width: 210 }, // Least Important
];
const GUTTER = 40;
const ROW = 26;
/** The header and two respondents' twelve answers each. The last four rows fade out inside the sheet. */
export const ROWS = 25;
export const FADE = 4;
export const SHEET: Rect = { x: 48, y: 48, width: GUTTER + COLUMNS.reduce((sum, c) => sum + c.width, 0), height: (ROWS + 1) * ROW };
export const WORLD = { width: SHEET.width + 96, height: SHEET.height + 96 };

/**
 * The raw export: every question each respondent answered, with the four
 * metrics shown and the two picked (Patrick, December 8, 2026). One
 * respondent's twelve rows, the same person the survey video follows, then the
 * next respondent's, fading out at the sheet's bottom. The columns after Least Important
 * (Time, which recorded nothing, and Completed At) are left off the edge. A
 * still; the timeline only holds the frame.
 */
export const script = timeline().wait(1).build();
export const STATIC_TIME = 0.5;

/** The view's width: the sheet with 96 px either side, about 74% on the card. The results sheet shows at the same size. */
const VIEW = SHEET.width + 192;

export const shots: Shots = {
  // The whole sheet, smaller than true size and centred on the card, with
  // about as much card above and below it as beside it.
  sheet: { rect: { x: SHEET.x - 96, y: SHEET.y + SHEET.height / 2 - (VIEW * 0.75) / 2, width: VIEW, height: VIEW * 0.75 } },
};

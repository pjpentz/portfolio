// The chart builder's sample data. One practice throughout: about 208
// completed appointments a week, a goal of 180, eight clinicians, and income
// to match (Patrick's saved views in insight-builder, src/data/prototype.json,
// tidied so the numbers agree). "Today" is December 10, 2026.

/** The row the video pastes: the two years up to today, as one header row and one data row. */
export const csvHeaders = ['Total completed appointments', 'Total weeks', 'Avg weekly completed appointments', 'Goal'] as const;
export const csvRow = ['21600', '104.3', '207.1', '180'] as const;
export const csvText = `${csvHeaders.join(',')}\n${csvRow.join(',')}`;

/** The data entry step's placeholder and example, in the tool's words. */
export const csvExample = 'Total bookings,No shows,No show rate,Goal,Revenue\n1250,56,4.5,3.5,890000';

export const goal = 180;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
/** Days of 2026 each month holds up to today: December stops at the 10th. */
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 10];
/** Completed appointments a week, month by month: a summer dip, a fall high, the holidays. */
const WEEKLY = [196, 204, 211, 207, 214, 203, 192, 198, 216, 221, 209, 187];

export type MonthRow = { month: string; short: string; total: number; weeks: number; avg: number };

/** This year by month, as the tool spreads the pasted row and divides it back out. */
export const months: readonly MonthRow[] = MONTHS.map((short, i) => {
  const weeks = (DAYS[i] ?? 0) / 7;
  const total = Math.round((WEEKLY[i] ?? 0) * weeks);
  return { month: `${short} 2026`, short, total, weeks, avg: total / weeks };
});

/** The card's number: the average of the months, as the view's aggregate works it out. */
export const weeklyAverage = months.reduce((sum, m) => sum + m.avg, 0) / months.length;

/** The wizard's preview: the "All" range, one row a year, adding back up to the pasted row. */
export const years = (() => {
  const total2026 = months.reduce((sum, m) => sum + m.total, 0);
  const weeks2026 = months.reduce((sum, m) => sum + m.weeks, 0);
  const rows = [
    { year: '2024', total: 591, weeks: 21 / 7 },
    { year: '2025', total: 21600 - 591 - total2026, weeks: 365 / 7 },
    { year: '2026', total: total2026, weeks: weeks2026 },
  ];
  return rows.map(r => ({ ...r, avg: r.total / r.weeks }));
})();

export const number = (n: number, digits = 0) => n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const plain = (n: number, digits: number) => n.toFixed(digits);

/** The data table under the chart: the four columns, Goal hidden as in the saved view. */
export const tableColumns = ['Month', 'Total completed appointments', 'Total weeks', 'Avg weekly completed appointments'] as const;
export const tableRows: readonly (readonly string[])[] = months.map(m => [m.month, number(m.total), plain(m.weeks, 2), plain(m.avg, 2)]);

/** The preview table, formatted the way the tool prints it. */
export const previewColumns = ['Year', ...csvHeaders] as const;
export const previewRows: readonly (readonly string[])[] = years.map(y => [y.year, String(y.total), plain(y.weeks, 2), plain(y.avg, 2), String(goal)]);

/* The four saved views in the grid. Each mirrors one of Patrick's, with
   numbers for the same practice. */

/**
 * Caseload health, Clients seen over the year, each client counted once: new
 * if their first appointment was this year, returning if they were a client
 * before it. Counted by month, a January client would be new in January and
 * returning in February.
 */
export const clientsSeen = { new: 1211, returning: 388 };

/** Appointment volume, Avg weekly completed appointments by clinician. Seven, so the card matches its neighbor's height. */
export const clinicians: readonly { name: string; avg: number }[] = [
  { name: 'Dr. Sarah Chen', avg: 27.1 },
  { name: 'Dr. Michael Rodriguez', avg: 24.6 },
  { name: 'Dr. Emily Thompson', avg: 31.3 },
  { name: 'Dr. Hitesh Solanki', avg: 28.4 },
  { name: 'Dr. Maria Garcia', avg: 25.5 },
  { name: 'Dr. Jennifer Lee', avg: 26.6 },
  { name: 'Dr. Robert Johnson', avg: 23.0 },
];

/** Attendance rates, Overall cancellation & no show rate by month, in percent. */
export const attendance = {
  noShow: [4.8, 4.5, 4.2, 4.4, 4.1, 4.6, 5.0, 4.7, 4.0, 3.9, 4.3, 5.2],
  canceled: [1.7, 1.5, 1.4, 1.5, 1.3, 1.6, 1.9, 1.7, 1.3, 1.2, 1.5, 2.0],
  late: [3.7, 3.5, 3.3, 3.4, 3.2, 3.6, 3.9, 3.6, 3.1, 3.0, 3.4, 4.1],
  clinician: [1.0, 0.9, 0.8, 1.1, 0.9, 1.2, 1.4, 1.1, 0.8, 0.7, 0.9, 1.3],
  goal: 10,
};

/**
 * Financial performance, Cumulative income for November, week by week, against
 * the month's goal: ahead of pace until Thanksgiving week, then short of it.
 */
export const income = {
  weeks: ['Nov 1', 'Nov 8', 'Nov 15', 'Nov 22', 'Nov 29'],
  /** Through the 7th, 14th, 21st, 28th and 30th. */
  cumulative: [29600, 58200, 86500, 101600, 108400],
  monthlyGoal: 112000,
  /** The goal's pace on the same days. */
  pace: [7, 14, 21, 28, 30].map(day => Math.round((112000 * day) / 30)),
};

export { MONTHS as monthLabels };

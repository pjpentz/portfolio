// Two things pairs built in the workshop, recreated from Patrick's screen
// captures of the session (November 30, 2026). Every number is the pairs'
// own, from simulated practices. The forecast's monthly lines are read off
// its chart; the points it labeled (August and the year's end) are exact.

/** A pair's visual explainer, made as a Claude artifact: is this a crisis? */
export const TEMPERATURE = {
  title: 'Is this a crisis? A practice temperature check',
  tag: 'Hot',
  topic: 'Workload',
  headline: 'Income looks flat because you filled a gap',
  sub: 'Your senior clinician went from about 24 sessions a week last year to about 18 since July.',
  rows: [
    { who: 'Senior clinician', before: 23.7, after: 18.2, you: false },
    { who: 'You (owner)', before: 14.1, after: 18.5, you: true },
    { who: 'Newest clinician', before: 10.5, after: 13.8, you: false },
    { who: 'Other clinician 1', before: 17.5, after: 16.5, you: false },
    { who: 'Other clinician 2', before: 19.1, after: 19.1, you: false },
  ],
  note: 'Completed sessions per week: all of 2025 vs July 1 to November 14, 2026.',
} as const;

/** The pair with the cash problem: a forecast of whether the practice can afford a rent increase once billing is fixed. */
export const FORECAST = {
  title: 'Projection: can we afford the rent increase?',
  range: 'Nov 14, 2026 to Dec 31, 2027. Assumes the billing problems are fixed.',
  answer: 'Yes in the Base and Upside cases, but not in the Downside, at a $7,500 draw.',
  draw: '7500',
  stats: [
    { value: '$94,917', label: 'Base: 2027 profit before owner pay', tone: 'good' },
    { value: '$5,695', label: 'Base: owner pay per month after tax', tone: 'warn' },
    { value: '−$34,127', label: 'Downside: lowest month-end cash', tone: 'bad' },
  ],
  months: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  base: [2000, 3000, 12000, 19000, 25000, 15000, 21000, 22000, 23500, 22572, 20000, 18000, 17000, 17162],
  upside: [3000, 8000, 20000, 28000, 36000, 27000, 35000, 39000, 44000, 47017, 53000, 51000, 52000, 56633],
  downside: [0, -7500, -10000, -11500, -10000, -22000, -19500, -20500, -22000, -25384, -26000, -35000, -39000, -41240],
} as const;

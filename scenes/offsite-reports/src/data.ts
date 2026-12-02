// Plaza Bridge Counseling, the simulated practice the highlight follows. Every
// number is read from its report exports and records in the workshop's
// simulator kit (build/p1, as of November 15, 2026; paths in docs/private),
// with the kit's own metric definitions and goals, so the viewer
// agrees with the hero's answer: 555 insurance sessions not filed since June.

export const PRACTICE = 'Plaza Bridge Counseling';

/** The Insights pages, as the viewer's sidebar lists them. */
export const INSIGHT_PAGES = ['Caseload health', 'Session volume', 'Financial performance', 'Attendance rates', 'Progress note compliance', 'Clinician snapshot'] as const;

/** Financial performance's highlight: this month's income against the pro-rated monthly goal of $42,000. */
export const INCOME_GOAL = { behind: 6191, pace: 21000 } as const;

/** Cumulative income, last quarter by week, against the goal pace (the monthly goal of $42,000, pro-rated). */
export const CUMULATIVE = [
  { week: 'Week of Jun 29 (Jul 1-5 only)', short: 'Jun 29', income: 5488.6, pace: 6774.19 },
  { week: 'Week of Jul 6', short: 'Jul 6', income: 15547.6, pace: 16258.06 },
  { week: 'Week of Jul 13', short: 'Jul 13', income: 25894, pace: 25741.94 },
  { week: 'Week of Jul 20', short: 'Jul 20', income: 34153.8, pace: 35225.81 },
  { week: 'Week of Jul 27', short: 'Jul 27', income: 40557.6, pace: 44709.68 },
  { week: 'Week of Aug 3', short: 'Aug 3', income: 45213.4, pace: 54193.55 },
  { week: 'Week of Aug 10', short: 'Aug 10', income: 50570, pace: 63677.42 },
  { week: 'Week of Aug 17', short: 'Aug 17', income: 55467.8, pace: 73161.29 },
  { week: 'Week of Aug 24', short: 'Aug 24', income: 62538, pace: 82645.16 },
  { week: 'Week of Aug 31', short: 'Aug 31', income: 71334.6, pace: 92400 },
  { week: 'Week of Sep 7', short: 'Sep 7', income: 79268.4, pace: 102200 },
  { week: 'Week of Sep 14', short: 'Sep 14', income: 87081.2, pace: 112000 },
  { week: 'Week of Sep 21', short: 'Sep 21', income: 95596.6, pace: 121800 },
  { week: 'Week of Sep 28 (Sep 28-30 only)', short: 'Sep 28', income: 99837.6, pace: 126000 },
] as const;
export const MONTHLY_GOAL = 42000;

/** The Reports sections and their reports, as the viewer groups them in its sidebar. */
export const REPORT_SECTIONS = [
  { title: 'Income', reports: ['Income allocation', 'Income', 'Referral income', 'Payouts'] },
  { title: 'Billing', reports: ['Outstanding balances', 'Client invoice aging', 'Clinician invoicing', 'Invoices'] },
  { title: 'Clients & Appointments', reports: ['Appointment status', 'Attendance', 'Client details', 'Progress notes'] },
  { title: 'Insurance', reports: ['Unpaid insurance appointments', 'Outstanding claims', 'Filed claims', 'Payment reports'] },
] as const;

/** Outstanding claims, by payer, as of November 15. */
export const CLAIMS = [
  { payer: 'Northbrook Health Alliance', unbilled: 33690, charges: 16290, due30: 14770, due60: 10595, balance: 13649.6 },
  { payer: 'Kestrel Health Cooperative', unbilled: 34280, charges: 10540, due30: 10190, due60: 7655, balance: 8726 },
  { payer: 'Tallgrass Health Partners', unbilled: 20145, charges: 18210, due30: 17985, due60: 15620, balance: 14548.2 },
  { payer: 'Ironwood Employee Health', unbilled: 12470, charges: 8835, due30: 8260, due60: 5470, balance: 6867 },
] as const;

/** Unpaid insurance appointments from June 29, oldest first: the first page of 860 rows, 555 of them never filed. */
export const UNPAID = {
  range: 'Jun 29 – Nov 15, 2026',
  total: 860,
  rows: [
    { date: '06/29/2026', client: 'Wyatt Talley', billed: 160, insBilled: 130, balance: 130 },
    { date: '06/29/2026', client: 'Felix Mendoza', billed: 160, insBilled: 74, balance: 74 },
    { date: '06/29/2026', client: 'Beau Stein', billed: 190, insBilled: 190, balance: 190 },
    { date: '06/29/2026', client: 'Yolanda Morris', billed: 215, insBilled: 165, balance: 165 },
    { date: '06/29/2026', client: 'Kenneth Hopkins', billed: 190, insBilled: 170, balance: 170 },
    { date: '06/29/2026', client: 'Bailey Wade', billed: 190, insBilled: 190, balance: 190 },
    { date: '06/29/2026', client: 'Shayla Cummings', billed: 160, insBilled: 160, balance: 160 },
    { date: '06/29/2026', client: 'Erica Fox', billed: 160, insBilled: 125, balance: 125 },
    { date: '06/29/2026', client: 'Tessa Myers', billed: 190, insBilled: 145, balance: 145 },
    { date: '06/29/2026', client: 'Juliana Valdez', billed: 190, insBilled: 167.6, balance: 167.6 },
  ],
} as const;

/**
 * The owner's question in Claude, a different one from the hero's, and the
 * start of an answer from the same records: the 555 sessions never filed come
 * to $80,782.80 of insurance never claimed, and insurance payments fell from
 * $20,102 in June to $2,984 in August (the Income report).
 */
export const QUESTION = 'We’re busier than ever, but income is behind this month. What’s going on?';
export const STEPS_FOLDED = 'Read 3 files, ran 2 queries';
export const ANSWER = {
  headline: 'Insurance claims stopped going out after June.',
  label: 'What the records show',
  findings: [
    '555 insurance sessions since June 29 were never filed, about $80,800 that insurance hasn’t been asked for.',
    'Insurance payments fell from about $20,000 a month to $3,000 in August.',
  ],
} as const;
export const ANSWER_PARTS = [ANSWER.headline, ...ANSWER.findings] as const;


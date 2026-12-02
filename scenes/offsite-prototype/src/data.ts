// Practice 1 of the workshop's simulator, Plaza Bridge Counseling: made up,
// four years of records that agree. The files, their sizes and every row
// below are the kit's own (paths in docs/private/projects/analytics-offsite.md).
// The answer is condensed from the practice's answer key, in the order the AI
// answered in the dry runs: what the records show, apart from
// what it would do.

export const PRACTICE = 'Plaza Bridge Counseling';
export const FOLDER = 'plaza-bridge-counseling';

/** The practice's folder, as Finder lists it with three folders open. */
export type FinderRow = { name: string; size?: string; depth: 0 | 1; folder?: 'open' | 'closed'; id?: string };
export const ROWS: readonly FinderRow[] = [
  { name: 'bank', depth: 0, folder: 'open' },
  { name: 'bank_transactions.csv', size: '159 KB', depth: 1, id: 'bank' },
  { name: 'books', depth: 0, folder: 'open' },
  { name: 'general_ledger.csv', size: '224 KB', depth: 1 },
  { name: 'data', depth: 0, folder: 'open' },
  { name: 'appointments.csv', size: '2.7 MB', depth: 1 },
  { name: 'claims.csv', size: '1.7 MB', depth: 1, id: 'claims' },
  { name: 'payments.csv', size: '713 KB', depth: 1 },
  { name: 'documents', depth: 0, folder: 'closed' },
  { name: 'payroll', depth: 0, folder: 'closed' },
  { name: 'spreadsheets', depth: 0, folder: 'closed' },
  { name: 'AGENTS.md', size: '4 KB', depth: 0 },
];

/** Quick Look on claims.csv: August 10 and 11, 2026, a few columns of the real rows. One payer denies everything. */
export const CLAIMS = {
  file: 'claims.csv',
  meta: '10,072 rows',
  columns: ['claim_id', 'date_of_service', 'payer', 'billed', 'status', 'denial'],
  rows: [
    ['CL0012609', '2026-08-10', 'Kestrel Health Cooperative', '190.00', 'Paid', ''],
    ['CL0012587', '2026-08-10', 'Northbrook Health Alliance', '190.00', 'Paid', ''],
    ['CL0012586', '2026-08-10', 'Tallgrass Health Partners', '190.00', 'Denied', 'CO-16'],
    ['CL0012582', '2026-08-11', 'Ironwood Employee Health', '190.00', 'Paid', ''],
    ['CL0012577', '2026-08-11', 'Kestrel Health Cooperative', '190.00', 'Paid', ''],
    ['CL0012584', '2026-08-11', 'Kestrel Health Cooperative', '225.00', 'Paid', ''],
    ['CL0012580', '2026-08-11', 'Tallgrass Health Partners', '190.00', 'Denied', 'CO-16'],
    ['CL0012576', '2026-08-11', 'Kestrel Health Cooperative', '190.00', 'Paid', ''],
    ['CL0012585', '2026-08-11', 'Northbrook Health Alliance', '190.00', 'Paid', ''],
    ['CL0012581', '2026-08-11', 'Tallgrass Health Partners', '190.00', 'Denied', 'CO-16'],
  ],
  /** The rows that say Denied, for the scene to mark. */
  strong: (row: readonly string[]) => row[4] === 'Denied',
} as const;

/** Quick Look on bank_transactions.csv: October 1, 2026, when payroll, rent and the owner's draw leave $4,528. */
export const BANK = {
  file: 'bank_transactions.csv',
  meta: '2,460 rows',
  columns: ['date', 'description', 'amount', 'balance'],
  rows: [
    ['2026-09-30', 'NORTHBROOK HEALTH ALLI HCCLAIMPMT', '1,207.00', '27,865.63'],
    ['2026-09-30', 'STRIPE TRANSFER PO001313', '675.46', '28,541.09'],
    ['2026-10-01', 'KESTREL HEALTH COOPERA HCCLAIMPMT', '710.00', '29,253.44'],
    ['2026-10-01', 'STRIPE TRANSFER PO001314', '663.76', '29,917.20'],
    ['2026-10-01', 'PAYWELL PAYROLL DD 1002', '-10,554.25', '19,362.95'],
    ['2026-10-01', 'PAYWELL PAYROLL TAX 1002', '-3,183.24', '16,179.71'],
    ['2026-10-01', 'OAK STREET PROPERTIE RENT OCT26', '-4,039.28', '12,140.43'],
    ['2026-10-01', 'GOOGLE *WORKSPACE', '-112.00', '12,028.43'],
    ['2026-10-01', 'ONLINE TRANSFER TO OWNER CHK', '-7,500.00', '4,528.43'],
    ['2026-10-02', 'STRIPE TRANSFER PO001315', '1,547.72', '6,076.15'],
  ],
  strong: (row: readonly string[]) => row[3] === '4,528.43',
} as const;

/** The persona card's opening line, pasted in as the groups did. */
export const QUESTION = 'We’re fuller than ever and I nearly missed payroll last month. I think we need more clients.';
export const SESSION = 'Missed payroll, more clients?';

/** What Claude reads: the same files the video just opened. */
export const STEPS = [
  { verb: 'Read', what: 'docs/metric-definitions.md' },
  { verb: 'Queried', what: 'data/claims.csv' },
  { verb: 'Read', what: 'bank/bank_transactions.csv' },
] as const;
export const STEPS_FOLDED = 'Read 2 files, ran 1 query';

export const HEADLINE = 'The records point to a billing problem, not a demand problem.';
export const LABEL = 'What the records show';
export const FINDINGS = [
  { text: 'You’re full. Nobody has room for new clients, and there’s a waitlist.' },
  { text: 'Since your biller left in June, 555 insurance sessions were never billed, and one payer denies 9 in 10 new claims.' },
  { text: 'On October 1, payroll, rent and your draw left $4,528 in the bank.' },
] as const;
export const ANSWER_PARTS = [HEADLINE, ...FINDINGS.map(f => f.text)];

/** Insurance sessions never billed, by month of service through Nov 15. They add up to 555. */
export const CHART = {
  title: 'Insurance sessions never billed, June to Nov 15',
  bars: [
    { label: 'Jun', value: 27 }, { label: 'Jul', value: 201 }, { label: 'Aug', value: 97 },
    { label: 'Sep', value: 68 }, { label: 'Oct', value: 66 }, { label: 'Nov', value: 96 },
  ],
} as const;

export const NEXT = 'I’d bill every session still inside its filing window first. Want them listed by deadline?';

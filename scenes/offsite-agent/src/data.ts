// The owner's question and the agent's answer, from Practice 1 of the
// workshop's simulator (Plaza Bridge Counseling, all records made up). The
// numbers are the kit's own (Practice 1's kit and its sealed answer key; the
// repo's path is in docs/private/projects/analytics-offsite.md): 555 insurance
// sessions never billed since the biller left, one payer denying 92% of new
// claims, and the insurance owed rising from about $24k to $59k. The answer
// is condensed from those findings, written the way the AI answered in
// the dry runs: what the records show, with their sources, kept apart from
// what it would do.

export const PRACTICE = 'Plaza Bridge Counseling';
export const FOLDER = 'plaza-bridge-counseling';

/** The persona card's opening line, pasted in as the groups did. */
export const QUESTION = 'We’re fuller than ever and I nearly missed payroll last month. I think we need more clients.';

/** What the agent reads before answering, in the order it shows them. */
export const STEPS = [
  { verb: 'Read', what: 'docs/metric-definitions.md' },
  { verb: 'Queried', what: 'data/practice.sqlite · appointments, claims' },
  { verb: 'Read', what: 'bank/bank_transactions.csv' },
] as const;

export const HEADLINE = 'The records point to a billing problem, not a demand problem.';

/** What the records show, each with the files it came from. */
export const FINDINGS = [
  { text: 'You’re full. Nobody has room for new clients, and there’s a waitlist.', sources: ['appointments'] },
  { text: 'Since your biller left in June, 555 insurance sessions were never billed, and one payer denies 9 in 10 new claims.', sources: ['claims'] },
  { text: 'Insurers owe you about $59k, up from $24k in the spring.', sources: ['claims', 'bank'] },
] as const;

/** Insurance sessions never billed, by month of service through Nov 15, the kit's "today" (appointments and claims). They add up to the 555 in the answer. */
export const UNBILLED = [
  { month: 'Jun', value: 27 },
  { month: 'Jul', value: 201 },
  { month: 'Aug', value: 97 },
  { month: 'Sep', value: 68 },
  { month: 'Oct', value: 66 },
  { month: 'Nov', value: 96 },
] as const;
export const CHART_TITLE = 'Insurance sessions never billed, June to Nov 15';

/** What it would do, kept apart from what it found. */
export const NEXT = 'I’d bill every session still inside its filing window first. Want them listed by deadline?';

/** The steps fold into one line once the answer starts, as Claude shows them. */
/** Claude names the session from the prompt. */
export const SESSION_TITLE = 'Missed payroll, more clients?';

export const STEPS_SUMMARY = 'Read 2 files, ran 1 query';

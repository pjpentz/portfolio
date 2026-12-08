// The survey's real content. Metric labels and descriptions are the tool's own
// (convex/designs.ts). The answers and results come from its last export, on
// January 3, 2026: 122 completed surveys, collected November 3 to December 4,
// 2025. Only what the export holds without anyone's contact details or
// comments is here. The metrics, answers and results were generated from the
// CSVs, so fix them there rather than by hand.

export type Metric = { label: string; description: string };

/** The 16 metrics, keyed by their label. */
export const metrics: Record<string, Metric> = {
  "Total collected payments": { label: "Total collected payments", description: "The total payments received from all sources." },
  "Client satisfaction score": { label: "Client satisfaction score", description: "The average client satisfaction score obtained from surveys." },
  "Gross income after stripe fees": { label: "Gross income after stripe fees", description: "Total income minus processing fees." },
  "First-pass claim acceptance rate": { label: "First-pass claim acceptance rate", description: "Percentage of claims accepted on the first submission." },
  "Average time to payment": { label: "Average time to payment", description: "Average number of days to receive payment from payers/payors." },
  "Total denied claims": { label: "Total denied claims", description: "The total number of claims rejected by payers." },
  "Total completed sessions": { label: "Total completed sessions", description: "Total sessions delivered and recorded as show." },
  "Total upcoming sessions": { label: "Total upcoming sessions", description: "The total number of scheduled, future sessions." },
  "Average weekly completed sessions": { label: "Average weekly completed sessions", description: "The average number of sessions completed each week." },
  "No-show and cancellation rate": { label: "No-show and cancellation rate", description: "Percentage of scheduled sessions that were missed or canceled." },
  "Total no-shows and cancellations by status": { label: "Total no-shows and cancellations by status", description: "Missed/canceled appointments broken down by status (e.g., no-show, canceled, etc)" },
  "Schedule utilization rate": { label: "Schedule utilization rate", description: "The percentage of available hours that are booked with sessions." },
  "Client retention/churn rate": { label: "Client retention/churn rate", description: "The rate at which clients continue versus discontinue service." },
  "Average sessions per client": { label: "Average sessions per client", description: "The average number of sessions a client has per year." },
  "Average time to submit notes": { label: "Average time to submit notes", description: "The average number of hours/days between a session and note completion." },
  "Total incomplete notes by age": { label: "Total incomplete notes by age", description: "A count of outstanding notes, categorized by how long they've been overdue." },
};

/** One row of the raw export: a question as one respondent answered it. Time (seconds) recorded nothing and Completed At isn't shown, so both are left out. */
export type Answer = { session: string; block: string; question: number; items: readonly [string, string, string, string]; most: string; least: string };

/**
 * 24 consecutive rows of the raw export: all 12 answers from one respondent, in
 * block B, then the next respondent's. The answers are real; the session IDs
 * are made up, so nothing here leads back to a respondent. The first
 * respondent's first two questions are the ones the survey video shows.
 */
export const answers: readonly Answer[] = [
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 1, items: ["Client retention/churn rate", "Total upcoming sessions", "Total denied claims", "Total no-shows and cancellations by status"], most: "Client retention/churn rate", least: "Total denied claims" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 2, items: ["Average weekly completed sessions", "Schedule utilization rate", "Total collected payments", "Total completed sessions"], most: "Schedule utilization rate", least: "Total collected payments" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 3, items: ["Client retention/churn rate", "Average weekly completed sessions", "Average sessions per client", "No-show and cancellation rate"], most: "Average weekly completed sessions", least: "Average sessions per client" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 4, items: ["Client retention/churn rate", "Average time to payment", "Gross income after stripe fees", "Total incomplete notes by age"], most: "Total incomplete notes by age", least: "Gross income after stripe fees" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 5, items: ["Total collected payments", "Total incomplete notes by age", "Gross income after stripe fees", "No-show and cancellation rate"], most: "Total incomplete notes by age", least: "No-show and cancellation rate" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 6, items: ["Gross income after stripe fees", "Total upcoming sessions", "Total completed sessions", "First-pass claim acceptance rate"], most: "Total completed sessions", least: "First-pass claim acceptance rate" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 7, items: ["Average time to payment", "Total collected payments", "Client satisfaction score", "Total denied claims"], most: "Client satisfaction score", least: "Total denied claims" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 8, items: ["Average sessions per client", "First-pass claim acceptance rate", "Total denied claims", "Average time to submit notes"], most: "Average sessions per client", least: "First-pass claim acceptance rate" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 9, items: ["Average time to submit notes", "Client satisfaction score", "Average weekly completed sessions", "First-pass claim acceptance rate"], most: "Client satisfaction score", least: "First-pass claim acceptance rate" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 10, items: ["Total completed sessions", "Schedule utilization rate", "Average time to payment", "Average sessions per client"], most: "Average sessions per client", least: "Total completed sessions" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 11, items: ["No-show and cancellation rate", "Total no-shows and cancellations by status", "Client satisfaction score", "Total upcoming sessions"], most: "Client satisfaction score", least: "Total upcoming sessions" },
  { session: "3ab94c12-2b6b-4deb-950d-339af618ede0", block: "B", question: 12, items: ["Schedule utilization rate", "Total incomplete notes by age", "Average time to submit notes", "Total no-shows and cancellations by status"], most: "Schedule utilization rate", least: "Total no-shows and cancellations by status" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 1, items: ["Total incomplete notes by age", "Average time to payment", "Total no-shows and cancellations by status", "Total collected payments"], most: "Total incomplete notes by age", least: "Total collected payments" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 2, items: ["Average sessions per client", "Client retention/churn rate", "Schedule utilization rate", "Total no-shows and cancellations by status"], most: "Client retention/churn rate", least: "Average sessions per client" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 3, items: ["Total denied claims", "Average time to payment", "First-pass claim acceptance rate", "Gross income after stripe fees"], most: "Average time to payment", least: "Total denied claims" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 4, items: ["Average weekly completed sessions", "Gross income after stripe fees", "Total completed sessions", "Average time to submit notes"], most: "Average time to submit notes", least: "Gross income after stripe fees" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 5, items: ["Schedule utilization rate", "Average time to submit notes", "Total upcoming sessions", "Average time to payment"], most: "Average time to submit notes", least: "Total upcoming sessions" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 6, items: ["Average sessions per client", "Total denied claims", "Total no-shows and cancellations by status", "Total completed sessions"], most: "Total no-shows and cancellations by status", least: "Average sessions per client" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 7, items: ["Total denied claims", "Client satisfaction score", "Schedule utilization rate", "Client retention/churn rate"], most: "Client retention/churn rate", least: "Schedule utilization rate" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 8, items: ["Total upcoming sessions", "First-pass claim acceptance rate", "No-show and cancellation rate", "Average sessions per client"], most: "No-show and cancellation rate", least: "Average sessions per client" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 9, items: ["Client retention/churn rate", "First-pass claim acceptance rate", "Total collected payments", "No-show and cancellation rate"], most: "No-show and cancellation rate", least: "First-pass claim acceptance rate" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 10, items: ["Total incomplete notes by age", "Gross income after stripe fees", "Client satisfaction score", "Average weekly completed sessions"], most: "Total incomplete notes by age", least: "Gross income after stripe fees" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 11, items: ["Client satisfaction score", "Total upcoming sessions", "Total collected payments", "Total completed sessions"], most: "Total collected payments", least: "Client satisfaction score" },
  { session: "9dedaa57-47e9-4614-b34d-eae6a766889b", block: "C", question: 12, items: ["Average weekly completed sessions", "No-show and cancellation rate", "Total incomplete notes by age", "Average time to submit notes"], most: "Average time to submit notes", least: "No-show and cancellation rate" },
];

/** One row of the summary export: a metric's counts and its utility score, (most − least) / appearances × 100. */
export type Result = { rank: number; item: string; most: number; least: number; net: number; appearances: number; utility: string };

/** The summary export, ranked by utility score. */
export const results: readonly Result[] = [
  { rank: 1, item: "Client retention/churn rate", most: 216, least: 23, net: 193, appearances: 366, utility: "52.7" },
  { rank: 2, item: "Average weekly completed sessions", most: 146, least: 40, net: 106, appearances: 366, utility: "29.0" },
  { rank: 3, item: "No-show and cancellation rate", most: 114, least: 40, net: 74, appearances: 366, utility: "20.2" },
  { rank: 4, item: "Total completed sessions", most: 110, least: 42, net: 68, appearances: 366, utility: "18.6" },
  { rank: 5, item: "Total no-shows and cancellations by status", most: 102, least: 51, net: 51, appearances: 366, utility: "13.9" },
  { rank: 6, item: "Client satisfaction score", most: 119, least: 85, net: 34, appearances: 366, utility: "9.3" },
  { rank: 7, item: "Average sessions per client", most: 99, least: 68, net: 31, appearances: 366, utility: "8.5" },
  { rank: 8, item: "Schedule utilization rate", most: 102, least: 94, net: 8, appearances: 366, utility: "2.2" },
  { rank: 9, item: "Total collected payments", most: 80, least: 76, net: 4, appearances: 366, utility: "1.1" },
  { rank: 10, item: "Gross income after stripe fees", most: 89, least: 100, net: -11, appearances: 366, utility: "-3.0" },
  { rank: 11, item: "Total upcoming sessions", most: 69, least: 97, net: -28, appearances: 366, utility: "-7.7" },
  { rank: 12, item: "Average time to payment", most: 51, least: 115, net: -64, appearances: 366, utility: "-17.5" },
  { rank: 13, item: "Total incomplete notes by age", most: 60, least: 130, net: -70, appearances: 366, utility: "-19.1" },
  { rank: 14, item: "Average time to submit notes", most: 56, least: 139, net: -83, appearances: 366, utility: "-22.7" },
  { rank: 15, item: "Total denied claims", most: 23, least: 160, net: -137, appearances: 366, utility: "-37.4" },
  { rank: 16, item: "First-pass claim acceptance rate", most: 28, least: 204, net: -176, appearances: 366, utility: "-48.1" },
];

/** The metrics a row of the raw export showed, in the order the respondent saw them. */
export const shown = (answer: Answer): Metric[] => answer.items.map(label => metrics[label]!);

/**
 * The export script's output on January 3, 2026 (scripts/export-survey-data.ts),
 * after `npm run export-data`, as the terminal printed it.
 */
export const exportLog: readonly string[] = [
  '> max-diff-survey-tool@0.1.0 export-data',
  '> tsx scripts/export-survey-data.ts',
  '',
  '🚀 Starting Max-Diff survey data export...',
  '',
  '📊 Fetching completed surveys...',
  '   ✓ Found 122 completed surveys',
  '',
  '📝 Fetching task responses...',
  '   ✓ Found 1464 task responses (122 × 12)',
  '',
  '📄 Generating raw responses CSV...',
  '   ✓ Wrote raw-metrics-survey-2026-01-03.csv',
  '',
  '👥 Generating respondents CSV...',
  '   ✓ Wrote respondents-metrics-survey-2026-01-03.csv',
  '',
  '📊 Calculating utility scores...',
  '   ✓ Wrote summary-metrics-survey-2026-01-03.csv',
  '',
  '✅ Export complete!',
  '',
  '📁 Files saved to exports/',
  '   • raw-metrics-survey-2026-01-03.csv (1464 rows)',
  '   • respondents-metrics-survey-2026-01-03.csv (122 rows)',
  '   • summary-metrics-survey-2026-01-03.csv (16 rows)',
  '',
  '📈 Summary:',
  '   Total completed surveys: 122',
  '   Top priority: Client retention/churn rate (utility: 52.7)',
  '   Lowest priority: First-pass claim acceptance rate (utility: -48.1)',
  '',
  '💡 Import these CSV files into Google Sheets for further analysis!',
];

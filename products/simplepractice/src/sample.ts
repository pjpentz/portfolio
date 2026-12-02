import type { ChartMoment, Client, MeasureChart, MeasureResult, ResultItem, SavedNote, ScoreSummary, SeverityBand, ShareLists, TimelineDay } from './types.ts';

/*
 * Jamie Appleseed, the fictional client in every MBC video. One record, so the
 * three videos agree with each other and with themselves:
 *
 *   Mar 8 and Mar 22, 2023  First two sessions. Jamie fills in a PHQ-9 in session
 *                           each time, through the existing assessment flow.
 *   Mon Apr 3               Scheduling video: the clinician schedules the PHQ-9
 *                           to go out before every appointment. Next appointment
 *                           Wed Apr 5, so the first share goes out Apr 4.
 *   Tue Apr 4, 3:05 PM      Jamie completes it. Scoring video: 13, Moderate,
 *                           compared with Mar 22 (last, 17) and Mar 8 (baseline, 19).
 *                           Every item came down except sleep and concentration,
 *                           which rose to "nearly every day": the note's story.
 *   Apr 18 – Sep 5          GAD-7 and ASRS-v1.1 every two weeks.
 *   Sep 2023                Progress video: the Measures tab, next appointment Sep 20.
 *
 * Patrick's Figma and recordings were the source; the values below fix places
 * where they disagreed: item scores that didn't add up to the total, a GAD-7
 * out of 24 (it's out of 21), ASRS parts that didn't add up to the total, and
 * 2024 chart dates next to a 2023 chart. See each scene's spec.md.
 */

export const jamie: Client = {
  name: 'Jamie Appleseed',
  initials: 'JA',
  shortName: 'Jamie A.',
  firstName: 'Jamie',
  dob: '12/7/1990',
  age: 32,
  sex: 'Female',
  phone: '(636) 688-8996',
  email: 'jamie@appleseed.com',
  address: ['123 Arizona', 'Santa Monica, CA 90401-...'],
  portalPhone: '(909) 497-9954',
  contact: { name: 'Ryan Appleseed', relation: 'Spouse', phone: '(123) 424-3452', email: 'ryo@gmail.com' },
};

/** The scheduling video. */
export const beforeScheduling: ChartMoment = { nextAppointment: '04/05/2023', nextAppointmentTime: '1:50 PM', today: '4/3/2023', now: '10:06AM' };
/** The scoring video, the evening the first scheduled PHQ-9 came back. */
export const afterFirstShare: ChartMoment = { nextAppointment: '04/05/2023', nextAppointmentTime: '1:50 PM', today: '4/4/2023', now: '5:42PM' };
/** The progress video, five months in. */
export const fiveMonthsIn: ChartMoment = { nextAppointment: '09/20/2023', nextAppointmentTime: '1:50 PM', today: '9/12/2023', now: '9:18AM' };

const firstSessions: TimelineDay[] = [
  {
    date: 'MAR 22',
    items: [
      { kind: 'diagnosis', id: 'diagnosis', time: '4:05 PM', diagnosis: 'F32.1 – Major depressive disorder, single episode, moderate' },
      { kind: 'measure', id: 'phq9-mar22', time: '3:12 PM', measure: 'PHQ-9' },
      { kind: 'appointment', id: 'appointment2', time: '2:50 PM', title: 'Appointment #2', cpt: '90837', progressNote: true },
    ],
  },
  {
    date: 'MAR 8',
    items: [
      { kind: 'measure', id: 'phq9-mar8', time: '2:08 PM', measure: 'PHQ-9' },
      { kind: 'appointment', id: 'appointment1', time: '1:50 PM', title: 'Appointment #1', cpt: '90837', locked: true },
    ],
  },
];

/** The Overview timeline before the first scheduled share. */
export const timelineBeforeScheduling: readonly TimelineDay[] = firstSessions;

/** The Overview timeline once the first scheduled PHQ-9 is back. */
export const timelineAfterFirstShare: readonly TimelineDay[] = [
  { date: 'APR 4', items: [{ kind: 'measure', id: 'phq9', time: '3:05 PM', measure: 'PHQ-9' }] },
  ...firstSessions,
];

/**
 * The Overview timeline in September, newest first. Appointments run every two
 * weeks from Apr 5 (#3), so Sep 6 is #14; the GAD-7 and ASRS-v1.1 go out the day
 * before each one.
 */
export const timelineFiveMonthsIn: readonly TimelineDay[] = [
  { date: 'SEP 6', items: [{ kind: 'appointment', id: 'appointment14', time: '1:50 PM', title: 'Appointment #14', cpt: '90837', locked: true }] },
  {
    date: 'SEP 5',
    items: [
      { kind: 'measure', id: 'asrs-sep5', time: '6:15 PM', measure: 'ASRS-v1.1' },
      { kind: 'measure', id: 'gad7-sep5', time: '6:12 PM', measure: 'GAD-7' },
    ],
  },
  { date: 'AUG 23', items: [{ kind: 'appointment', id: 'appointment13', time: '1:50 PM', title: 'Appointment #13', cpt: '90837', locked: true }] },
  {
    date: 'AUG 22',
    items: [
      { kind: 'measure', id: 'asrs-aug22', time: '7:40 PM', measure: 'ASRS-v1.1' },
      { kind: 'measure', id: 'gad7-aug22', time: '7:36 PM', measure: 'GAD-7' },
    ],
  },
];

/**
 * What the share flow lists for Jamie on Apr 3. Patrick's Figma dates these in
 * 2022, before Jamie's first session; they're moved to her intake in March 2023.
 */
export const jamieShareLists: ShareLists = {
  // Patrick's call: the signed documents and the Notice of Privacy Practices are left
  // out, so Measures shows without scrolling, with room under it.
  signed: [],
  consent: [
    { name: 'Consent for Telehealth Consultation', sharedOn: '03/01/2023', status: 'Signed on 03/02/2023' },
    { name: 'Informed Consent for Psychotherapy', sharedOn: '03/01/2023', status: 'Signed on 03/02/2023' },
  ],
  measures: ['PHQ-9', 'GAD-7', 'AUDIT', 'CUDOS', 'DASS 21', 'DAST-10'],
  questionnaires: [
    { name: 'ABA Child Intake Form', sharedOn: 'Not sent' },
    { name: 'COVID-19 Pre-Appointment Screening Questionnaire', sharedOn: 'Not sent' },
    { name: 'Follow-Up LEAP Symptom Survey', sharedOn: 'Not sent' },
    { name: 'Nutrition Assessment - IFNA', sharedOn: 'Not sent' },
    { name: 'Testimonial Release Form - Colleagues', sharedOn: 'Not sent' },
  ],
};

export const phq9Bands: readonly SeverityBand[] = [
  { min: 0, max: 4, label: 'None–minimal', tone: 'sky' },
  { min: 5, max: 9, label: 'Mild', tone: 'mint' },
  { min: 10, max: 14, label: 'Moderate', tone: 'lemon' },
  { min: 15, max: 19, label: 'Moderately severe', tone: 'amber' },
  { min: 20, max: 27, label: 'Severe', tone: 'wine' },
];

const frequency = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'] as const;

/**
 * PHQ-9 answers: Apr 4, Mar 22 (last) and Mar 8 (baseline). Totals 13, 17 and 19,
 * Moderate after Moderately severe. Every item came down since last except sleep
 * and concentration, which rose to 3, so the table reads the note's story with a
 * change in every scored row. Question 9 stays at 0 throughout.
 */
const answers: readonly (readonly [string, number, number, number])[] = [
  ['Little interest or pleasure in doing things', 1, 2, 3],
  ['Feeling down, depressed, or hopeless', 1, 2, 3],
  ['Trouble falling or staying asleep, or sleeping too much', 3, 2, 2],
  ['Feeling tired or having little energy', 2, 3, 3],
  ['Poor appetite or overeating', 1, 2, 2],
  ['Feeling bad about yourself — or that you are a failure or have let yourself or your family down', 1, 2, 2],
  ['Trouble concentrating on things, such as reading the newspaper or watching television', 3, 2, 2],
  ['Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual', 1, 2, 2],
  ['Thoughts that you would be better off dead or of hurting yourself in some way.', 0, 0, 0],
];

const phq9Items: ResultItem[] = [
  ...answers.map(([question, now, last, baseline], i): ResultItem => ({
    number: i + 1,
    question,
    response: frequency[now] ?? '',
    score: now,
    max: 3,
    sinceLast: now - last,
    sinceBaseline: now - baseline,
  })),
  {
    number: 10,
    question: 'If you checked off any problem on this questionnaire so far, how difficult have these problems made it for you to do your work, take care of things at home, or get along with other people?',
    response: 'Very difficult',
    // Not part of the total; it sets the interpretation's second line.
    score: null,
    max: 3,
    sinceLast: null,
    sinceBaseline: null,
  },
];

export const phq9Result: MeasureResult = {
  name: 'PHQ-9',
  completed: '4/4/2023 3:05PM',
  score: phq9Items.reduce((sum, item) => sum + (item.score ?? 0), 0),
  max: 27,
  severity: 'Moderate',
  tone: 'lemon',
  interpretation: ['Scores from 10–14 indicate **moderate depression**.', 'The client’s symptoms make it **very difficult** to function.'],
  prompt: 'Over the **last 2 weeks**, how often have you been bothered by any of the following problems?',
  items: phq9Items,
  sources: ['Kroenke K, Spitzer RL. The PHQ-9: A new depression diagnostic and severity measure. Psychiatric Annals. 2002;32:509-515.'],
  disclaimer: 'This measure and its scoring information have been reproduced from source material and supporting literature. This tool should not be used as a substitute for clinical judgment.',
  guide: {
    title: 'PHQ-9 scoring guide',
    heading: 'Depression severity',
    bands: phq9Bands,
    citation: { before: 'Kroenke K, Spitzer RL. The PHQ-9: A new depression diagnostic and severity measure. ', journal: 'Psychiatric Annals', after: '. 2002;32:509-515.' },
  },
};

/**
 * The note Hitesh Solanki, Jamie's clinician, saves on the PHQ-9 that evening,
 * short enough to read as it's typed: sleep and concentration, or focus, are at
 * 3 of 3 and the only items that rose.
 */
export const phq9Note: SavedNote = {
  author: 'Hitesh Solanki',
  saved: '4/4/2023 5:44PM',
  text: 'Sleep and focus still high.',
};

/** Every two weeks from Apr 18 to Sep 5, 2023, the day before each appointment. */
const checkIns = ['Apr 18', 'May 2', 'May 16', 'May 30', 'Jun 13', 'Jun 27', 'Jul 11', 'Jul 25', 'Aug 8', 'Aug 22', 'Sep 5'].map(day => `${day}, 2023`);
/** Each month's label sits under its 15th, measured along the 140 days from Apr 18 to Sep 5. */
const months = [['Apr', -3], ['May', 27], ['Jun', 58], ['Jul', 88], ['Aug', 119], ['Sep', 150]].map(([label, day]) => ({ label: String(label), at: Number(day) / 140 }));

const change = (values: readonly number[]) => ({
  sinceBaseline: (values.at(-1) ?? 0) - (values[0] ?? 0),
  sinceLast: (values.at(-1) ?? 0) - (values.at(-2) ?? 0),
});

/**
 * A steady improvement from Severe to Mild, then one relapse in August, back to
 * Severe, and recovering again. Patrick's call: the earlier series swung up and
 * down too much. The first and last two values are unchanged, so the changes
 * (6 down since baseline, 2 down since last) and the latest score, 12, hold.
 */
const gad7Scores = [18, 17, 17, 16, 14, 13, 11, 9, 15, 14, 12];

export const gad7Chart: MeasureChart = {
  id: 'gad7',
  title: 'GAD-7',
  ...change(gad7Scores),
  dates: checkIns,
  months,
  ticks: [0, 5, 10, 15, 21],
  max: 21,
  plotHeight: 160,
  series: [{ id: 'total', label: 'Total', shape: 'circle', values: gad7Scores, max: 21 }],
  bands: [
    { min: 0, max: 4, label: 'None-minimal', tone: 'sky' },
    { min: 5, max: 9, label: 'Mild', tone: 'mint' },
    { min: 10, max: 14, label: 'Moderate', tone: 'lemon' },
    { min: 15, max: 21, label: 'Severe', tone: 'wine' },
  ],
};

// ASRS-v1.1 symptom counts: Part A has 6 items, Part B 12, and the total is their sum.
const asrsA = [5, 4, 5, 5, 4, 4, 3, 3, 3, 5, 4];
const asrsB = [10, 8, 9, 8, 7, 8, 6, 6, 5, 8, 6];
const asrsTotal = asrsA.map((a, i) => a + (asrsB[i] ?? 0));

export const asrsChart: MeasureChart = {
  id: 'asrs',
  title: 'ASRS-v1.1',
  statsFor: 'Total',
  ...change(asrsTotal),
  dates: checkIns,
  months,
  ticks: [0, 3, 6, 9, 12, 15, 18],
  max: 18,
  plotHeight: 192,
  series: [
    { id: 'total', label: 'Total', shape: 'circle', values: asrsTotal, max: 18 },
    { id: 'partA', label: 'Part A', shape: 'diamond', values: asrsA, max: 6 },
    { id: 'partB', label: 'Part B', shape: 'triangle', values: asrsB, max: 12 },
  ],
};

/*
 * The measure library's score cards, one per scoring pattern, from Patrick's
 * Figma (Score mockups). PHQ-9 is Jamie's Apr 4 result, so it matches the
 * scoring video; the others are library samples that belong to no named client.
 * Corrections to Figma: PCL-5's intrusion cluster scored 6 across its 5 items,
 * which puts at least one item at 2 and meets the criterion it said wasn't met,
 * so it's 4 and cognition and mood takes the other 2, keeping the total at 20;
 * AUDIT-C Plus 3 had cannabis at 3/4 "At risk" above other drugs at 2/4 "High
 * risk", so the two scores swap.
 */

/**
 * C-SSRS screener: a categorical risk level, no total. The three levels are
 * the Columbia screener's triage: low, moderate and high risk.
 */
export const cssrsScore: ScoreSummary = {
  id: 'cssrs',
  measure: 'C-SSRS',
  risk: {
    label: 'Low risk',
    level: 0,
    tones: ['lemon', 'amber', 'wine'],
    levels: ['Low risk', 'Moderate risk', 'High risk'],
  },
};

/** PHQ-9: one total on a gauge. Jamie's Apr 4 result from the scoring video. */
export const phq9Score: ScoreSummary = {
  id: 'phq9',
  measure: 'PHQ-9',
  gauge: { score: phq9Result.score, max: phq9Result.max, label: phq9Result.severity, tone: phq9Result.tone },
};

/**
 * AUDIT's risk zones, by the WHO manual's cutoffs. Zone II's lemon is Figma's;
 * the others follow the PHQ-9 bands' tones, low to high.
 */
export const auditZones: readonly SeverityBand[] = [
  { min: 0, max: 7, label: 'Zone I', tone: 'mint' },
  { min: 8, max: 15, label: 'Zone II', tone: 'lemon' },
  { min: 16, max: 19, label: 'Zone III', tone: 'amber' },
  { min: 20, max: 40, label: 'Zone IV', tone: 'wine' },
];

/**
 * An AUDIT result from its three domains: consumption (items 1–3, out of 12),
 * symptoms (items 4–6, out of 12) and harm (items 7–10, out of 16). The total is
 * their sum, and the gauge and every bar take its zone's tone, as Figma colors
 * Zone II.
 */
function auditResult(consumption: number, symptoms: number, harm: number): ScoreSummary {
  const score = consumption + symptoms + harm;
  const zone = auditZones.find(band => score >= band.min && score <= band.max);
  if (!zone) throw new Error(`No AUDIT zone holds ${score}`);
  const { label, tone } = zone;
  return {
    id: 'audit',
    measure: 'AUDIT',
    gauge: { score, max: 40, label, tone },
    subscales: [
      { label: 'Alcohol consumption', score: consumption, max: 12, tone },
      { label: 'Alcohol-related symptoms', score: symptoms, max: 12, tone },
      { label: 'Alcohol-related harm', score: harm, max: 16, tone },
    ],
  };
}

/** AUDIT: the total in its risk zone, with its three domains. 11 + 2 + 2 = 15, Zone II (8–15). */
export const auditScore: ScoreSummary = auditResult(11, 2, 2);

/**
 * The MBC hero's AUDIT results, one per zone, in the order the loop shows them.
 * Figma's result comes first, as the still. Each could come from real answers:
 * the harm domain's last two items score 0, 2 or 4, so 7 is 2 + 1 + 0 + 4 and 5
 * is 1 + 0 + 2 + 2. No domain is 0, so no bar empties.
 */
export const auditHeroResults: readonly ScoreSummary[] = [
  auditScore,
  // 6, Zone I: some drinking, nothing else.
  auditResult(4, 1, 1),
  // 24, Zone IV: heavy drinking, with symptoms and harm.
  auditResult(10, 7, 7),
  // 17, Zone III.
  auditResult(9, 3, 5),
];

/** AUDIT-C Plus 3: no total; each substance is scored and flagged on its own. */
export const auditCPlus3Score: ScoreSummary = {
  id: 'auditc',
  measure: 'AUDIT-C Plus 3',
  subscales: [
    { label: 'Alcohol', score: 6, max: 12, tone: 'lemon', note: '(Positive)' },
    { label: 'Cannabis', score: 2, max: 4, tone: 'lemon', note: '(At risk)' },
    { label: 'Other drugs', score: 3, max: 4, tone: 'wine', note: '(High risk)' },
    { label: 'Tobacco', score: 1, max: 4, tone: 'sky', note: '(Low risk)' },
  ],
};

/**
 * PCL-5: the total, and each symptom cluster against its DSM-5 criterion (an
 * item counts at 2 or more). 4 + 5 + 6 + 5 = 20 of 80, under the usual cutoff
 * of 31 to 33, and intrusion isn't met, so there's no provisional diagnosis.
 */
export const pcl5Score: ScoreSummary = {
  id: 'pcl5',
  measure: 'PCL-5',
  gauge: { score: 20, max: 80, label: 'Total', tone: 'mint' },
  criteria: {
    heading: ['Symptom cluster', 'Score', 'DSM-5 criteria'],
    rows: [
      { label: 'Intrusion', score: 4, max: 20, met: false },
      { label: 'Avoidance', score: 5, max: 8, met: true },
      { label: 'Alterations in cognition and mood', score: 6, max: 28, met: true },
      { label: 'Alterations in arousal and reactivity', score: 5, max: 24, met: true },
    ],
  },
};

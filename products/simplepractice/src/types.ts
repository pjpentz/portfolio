/** Content the SimplePractice components show. Sample values live in sample.ts. */

export type Client = {
  name: string;
  /** Initials for avatars, such as JA. */
  initials: string;
  /** Short name used in the share flow, such as Jamie A. */
  shortName: string;
  firstName: string;
  dob: string;
  age: number;
  sex: string;
  phone: string;
  email: string;
  address: readonly [string, string];
  /** The share flow's client line: name • email • phone. */
  portalPhone: string;
  contact: { name: string; relation: string; phone: string; email: string };
};

/** Where the client is in their care when a video happens. */
export type ChartMoment = {
  /** Header and right rail, MM/DD/YYYY. */
  nextAppointment: string;
  nextAppointmentTime: string;
  /** The chart note's date and time fields default to now. */
  today: string;
  now: string;
};

export type TimelineItem =
  | { kind: 'diagnosis'; id: string; time: string; diagnosis: string }
  | { kind: 'measure'; id: string; time: string; measure: string }
  | { kind: 'appointment'; id: string; time: string; title: string; cpt: string; progressNote?: boolean; locked?: boolean };

/** One date in the Overview timeline, newest first. */
export type TimelineDay = { date: string; items: readonly TimelineItem[] };

/** Severity tones map to the product's color ramps. */
export type Tone = 'sky' | 'mint' | 'lemon' | 'amber' | 'wine';

export type SeverityBand = { min: number; max: number; label: string; tone: Tone };

/** A change since an earlier result. Negative is fewer symptoms, which is better. */
export type Change = number | null;

export type ResultItem = {
  number: number;
  question: string;
  response: string;
  /** null for items that aren't scored, such as PHQ-9's difficulty question. */
  score: number | null;
  max: number;
  sinceLast: Change;
  sinceBaseline: Change;
};

/** A completed measure as its results page shows it. */
export type MeasureResult = {
  name: string;
  completed: string;
  score: number;
  max: number;
  severity: string;
  tone: Tone;
  /** Interpretation lines; **double asterisks** mark bold runs. */
  interpretation: readonly string[];
  prompt: string;
  items: readonly ResultItem[];
  sources: readonly string[];
  disclaimer: string;
  /** The scoring guide drawer. */
  guide: { title: string; heading: string; bands: readonly SeverityBand[]; citation: { before: string; journal: string; after: string } };
};

/** A clinician's note on a result, written in the Add note flyout and shown at the top of its page once saved. */
export type SavedNote = { author: string; saved: string; text: string };

/** A subscale or substance on a score card: a labelled bar, such as AUDIT's alcohol consumption 11/12. */
export type Subscale = { label: string; score: number; max: number; tone: Tone; /** A result after the score, such as (At risk). */ note?: string };

/** A row of a criteria table, such as PCL-5's symptom clusters against DSM-5. */
export type Criterion = { label: string; score: number; max: number; met: boolean };

/**
 * A measure's score card, the one pattern every measure's results start from.
 * The card keeps its title and frame, and each measure fills it with the parts
 * its scoring needs: a categorical risk level, a gauge for a total, bars for
 * subscales, a table for criteria. From Patrick's Figma (Score mockups).
 */
export type ScoreSummary = {
  id: string;
  measure: string;
  /** A categorical result: one of a few levels, each with its own tone, lowest first. */
  risk?: { label: string; level: number; tones: readonly Tone[]; /** Each level's name, lowest first, such as Moderate risk. */ levels?: readonly string[] };
  gauge?: { score: number; max: number; label: string; tone: Tone };
  subscales?: readonly Subscale[];
  criteria?: { heading: readonly [string, string, string]; rows: readonly Criterion[] };
};

export type SeriesShape = 'circle' | 'diamond' | 'triangle';

export type Series = { id: string; label: string; shape: SeriesShape; values: readonly number[]; max: number };

/** One chart on the Measures tab. */
export type MeasureChart = {
  id: string;
  title: string;
  /** Sub-heading above the change lines, such as Total on multi-part measures. */
  statsFor?: string;
  sinceBaseline: number;
  sinceLast: number;
  /** Completion dates of each point, as tooltips show them. */
  dates: readonly string[];
  /** Month labels under the axis; `at` runs 0..1 from the first check-in to the last. */
  months: readonly { label: string; at: number }[];
  ticks: readonly number[];
  max: number;
  /** Height of the plot in page pixels: 32 per gridline in Patrick's Figma. */
  plotHeight: number;
  series: readonly Series[];
  /** Single-score measures shade the axis by severity and badge the latest score. */
  bands?: readonly SeverityBand[];
};

/** A row in the share flow's item list. */
export type ShareDocument = { name: string; sharedOn: string; status?: string; signed?: boolean };

/** The share flow's sections above and below Measures, in the order it lists them. */
export type ShareLists = {
  signed: readonly ShareDocument[];
  consent: readonly ShareDocument[];
  measures: readonly string[];
  questionnaires: readonly ShareDocument[];
};

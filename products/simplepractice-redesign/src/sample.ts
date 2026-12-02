/*
 The practice every screen of the redesign shows: one week, one client list,
 one client record. Figma's placeholders are replaced with names that read as
 real and agree from screen to screen (Mason is the same adult everywhere).
 Prefixes on appointments are the clinician's initials, as in SimplePractice.
*/

export type EventStatus = 'blue' | 'green' | 'gray';

export type CalendarEvent = {
  id: string;
  /** 0 is Sunday. */
  day: number;
  /** Start hour on the 24-hour clock. */
  hour: number;
  time: string;
  label: string;
  status: EventStatus;
  note?: boolean;
  video?: boolean;
};

/**
 * A week in the calendar. Statuses follow SimplePractice's "Color: Status":
 * green for a session the client came to or is in now, blue for one still to
 * come, gray for a cancellation or an event that isn't a session.
 */
export type Week = {
  month: string;
  days: { name: string; date: number }[];
  /** Today's column, 0 for Sunday. */
  today: number;
  /** The current time, in hours after 8 AM. */
  now: number;
  events: CalendarEvent[];
};

const days = (first: number) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, i) => ({ name, date: first + i }));

export const WEEK: Week = {
  month: 'Sep 2026',
  days: days(6),
  today: 1,
  // 10:32 AM.
  now: 2.528,
  events: [
    { id: 'aaron', day: 1, hour: 10, time: '10am', label: 'PP: Aaron Pal', status: 'green', note: true, video: true },
    { id: 'jamie', day: 1, hour: 11, time: '11am', label: 'MM: Jamie Appleseed', status: 'blue', note: true },
    { id: 'louise', day: 1, hour: 12, time: '12pm', label: 'MM: Louise Becker', status: 'blue', video: true },
    { id: 'gene', day: 2, hour: 9, time: '9am', label: 'LA: Gene Alvarez', status: 'blue', video: true },
    { id: 'robert', day: 2, hour: 10, time: '10am', label: 'MM: Robert Burke', status: 'blue', video: true },
    { id: 'ashley', day: 2, hour: 11, time: '11am', label: 'AB: Ashley Park', status: 'blue' },
    { id: 'break', day: 2, hour: 13, time: '1pm', label: 'LW: Break', status: 'gray' },
    { id: 'ruth', day: 2, hour: 15, time: '3pm', label: 'MM: Ruth Babcock', status: 'blue', note: true, video: true },
    { id: 'bianca', day: 3, hour: 10, time: '10am', label: 'CA: Bianca Castelar', status: 'blue' },
    { id: 'eddie', day: 3, hour: 11, time: '11am', label: 'AC: Eddie Moreno', status: 'blue', note: true, video: true },
    { id: 'paul', day: 3, hour: 12, time: '12pm', label: 'MM: Paul Hiro', status: 'gray', video: true },
    { id: 'mason', day: 4, hour: 9, time: '9am', label: 'BA: Mason Ward', status: 'blue', note: true, video: true },
    { id: 'group', day: 4, hour: 10, time: '10am', label: 'LW: Group meeting', status: 'gray' },
    { id: 'bea', day: 4, hour: 12, time: '12pm', label: 'BT: Bea Shin', status: 'blue', note: true },
    { id: 'supervision', day: 4, hour: 13, time: '1pm', label: 'LW: Supervision', status: 'blue' },
    { id: 'pete', day: 5, hour: 10, time: '10am', label: 'MM: Pete Sullivan', status: 'blue', video: true },
    { id: 'john', day: 5, hour: 11, time: '11am', label: 'MM: John Williams', status: 'blue', note: true },
  ],
};

/**
 * The practice over two weeks, for the hero's passes: WEEK, then the one
 * after it, a Monday later. Both keep Figma's look: mostly upcoming sessions,
 * the morning's first ones held, and a few gray events. The same clients keep
 * their clinicians, a few keep their weekly slot, and clients from the client
 * list fill the rest. Hannah Yilmaz's request in Inbox, Thursdays at 2, is
 * booked.
 */
export const WEEKS: readonly Week[] = [
  WEEK,
  {
    month: 'Sep 2026',
    days: days(13),
    today: 1,
    // 11:20 AM.
    now: 3.333,
    events: [
      { id: 'aaron', day: 1, hour: 10, time: '10am', label: 'PP: Aaron Pal', status: 'green', note: true, video: true },
      { id: 'jamie', day: 1, hour: 11, time: '11am', label: 'MM: Jamie Appleseed', status: 'green', note: true },
      { id: 'olivia', day: 1, hour: 14, time: '2pm', label: 'MM: Olivia Mitchell', status: 'blue', video: true },
      { id: 'daniel', day: 1, hour: 16, time: '4pm', label: 'CA: Daniel Ochoa', status: 'gray' },
      { id: 'gene', day: 2, hour: 9, time: '9am', label: 'LA: Gene Alvarez', status: 'blue', video: true },
      { id: 'robert', day: 2, hour: 10, time: '10am', label: 'MM: Robert Burke', status: 'blue', video: true },
      { id: 'break', day: 2, hour: 12, time: '12pm', label: 'LW: Break', status: 'gray' },
      { id: 'ruth', day: 2, hour: 15, time: '3pm', label: 'MM: Ruth Babcock', status: 'blue', note: true, video: true },
      { id: 'priya', day: 2, hour: 17, time: '5pm', label: 'AB: Priya Venkatesh', status: 'blue' },
      { id: 'bianca', day: 3, hour: 10, time: '10am', label: 'CA: Bianca Castelar', status: 'blue' },
      { id: 'eddie', day: 3, hour: 11, time: '11am', label: 'AC: Eddie Moreno', status: 'blue', note: true, video: true },
      { id: 'supervision', day: 3, hour: 13, time: '1pm', label: 'LW: Supervision', status: 'blue' },
      { id: 'paul', day: 3, hour: 17, time: '5pm', label: 'MM: Paul Hiro', status: 'blue', video: true },
      { id: 'mason', day: 4, hour: 9, time: '9am', label: 'BA: Mason Ward', status: 'blue', note: true, video: true },
      { id: 'group', day: 4, hour: 10, time: '10am', label: 'LW: Group meeting', status: 'gray' },
      { id: 'hannah', day: 4, hour: 14, time: '2pm', label: 'MM: Hannah Yilmaz', status: 'blue', video: true },
      { id: 'pete', day: 5, hour: 10, time: '10am', label: 'MM: Pete Sullivan', status: 'blue', video: true },
      { id: 'bea', day: 5, hour: 12, time: '12pm', label: 'BT: Bea Shin', status: 'blue', note: true },
    ],
  },
];

export type NotificationTint = 'blue' | 'green' | 'yellow' | 'pink';

export type Notification = {
  id: string;
  title: string;
  detail: string;
  unread?: boolean;
  /** A count chip instead of the overflow button. */
  count?: number;
  icon: { tint: NotificationTint; glyph: 'envelope' | 'prescription' | 'calendarPlus' | 'invoice' | 'notesMedical' | 'calendarDay' | 'brain' } | { photo: 'jessica' | 'dennis' };
  badge?: 'alert' | 'automation';
};

export const NOTIFICATIONS: { section: string; items: Notification[] }[] = [
  {
    section: 'Time sensitive',
    items: [
      { id: 'email', title: 'Account email not verified', detail: 'Verify your email address to keep your account secure.', unread: true, icon: { tint: 'blue', glyph: 'envelope' }, badge: 'alert' },
      { id: 'prescriptions', title: 'Pending prescriptions', detail: 'Daniel Nguyen, Pete Sullivan', unread: true, count: 2, icon: { tint: 'green', glyph: 'prescription' } },
      { id: 'request', title: 'New client appointment request', detail: 'Hannah Yilmaz asked for Thu, Sep 10 at 2:00 pm', icon: { tint: 'yellow', glyph: 'calendarPlus' } },
    ],
  },
  {
    section: 'Today',
    items: [
      { id: 'uninvoiced', title: 'Uninvoiced amounts', detail: 'Denzel Robinson, Robert Burke', unread: true, count: 2, icon: { tint: 'green', glyph: 'invoice' } },
      { id: 'task', title: 'Task auto-created for Jessica Jay', detail: 'View task: Request appointments for Jamie Appleseed, Louise Becker, Shannon Baker, Mark Lee and Cassandra Ashley', unread: true, icon: { photo: 'jessica' }, badge: 'automation' },
      { id: 'notes', title: 'Missing progress notes', detail: 'Louise Becker, Chris Burmah, Joshua Thompson', unread: true, count: 3, icon: { tint: 'pink', glyph: 'notesMedical' } },
      { id: 'series', title: 'Appointment series ending for John Williams', detail: 'Series ends on Sep 30, 2026 at 4:00 pm. Schedule more appointments.', icon: { tint: 'yellow', glyph: 'calendarDay' } },
    ],
  },
  {
    section: 'Yesterday',
    items: [
      { id: 'mse', title: 'Missing mental status exam', detail: 'Aaron Pal, Ruth Babcock', unread: true, count: 2, icon: { tint: 'pink', glyph: 'brain' } },
      { id: 'payroll', title: 'Task completed by Dennis Demergen', detail: 'View task: Update payroll', icon: { photo: 'dennis' } },
    ],
  },
];

export type ContactLine =
  | { label: string; email: string }
  | { label: string; phone: string; texts: boolean; calls: boolean };

/** A relationship line; `[name]` marks the linked client. */
export type ClientRow = {
  id: string;
  name: string;
  type: 'Adult' | 'Child' | 'Couple';
  contact: ContactLine[];
  relationships: string[];
};

/** Sorted by last name, as the list's sort says. */
export const CLIENTS: ClientRow[] = [
  { id: 'brooks', name: 'Aiden Brooks', type: 'Adult', contact: [{ label: 'Home', email: 'aiden.brooks@icloud.com' }], relationships: ['No relationships'] },
  { id: 'dominguez', name: 'Rachel Dominguez', type: 'Adult', contact: [{ label: 'Home', email: 'r.dominguez@workmail.co' }, { label: 'Mobile', phone: '(212) 555-2345', texts: true, calls: false }], relationships: ['No relationships'] },
  { id: 'fernandez', name: 'Lucas Fernandez', type: 'Child', contact: [{ label: 'Home', email: 'maria.fernandez@gmail.com' }], relationships: ['Child of [Maria Fernandez]'] },
  { id: 'mitchell', name: 'Olivia Mitchell', type: 'Adult', contact: [{ label: 'Work', email: 'olivia.m@yahoo.com' }, { label: 'Mobile', phone: '(650) 555-8765', texts: false, calls: true }], relationships: ['Parent of [Liam Mitchell]', 'Client portal access for [Liam Mitchell]'] },
  { id: 'nakamura', name: 'James Nakamura', type: 'Adult', contact: [{ label: 'Work', email: 'j.nakamura@icloud.com' }, { label: 'Mobile', phone: '(773) 555-4321', texts: true, calls: true }], relationships: ['Parent of [Nora Nakamura]'] },
  { id: 'ochoa', name: 'Daniel Ochoa', type: 'Adult', contact: [{ label: 'Home', email: 'd.ochoa@protonmail.com' }, { label: 'Mobile', phone: '(818) 555-1234', texts: false, calls: true }], relationships: ['No relationships'] },
  { id: 'reed', name: 'Sophia L. Reed', type: 'Child', contact: [{ label: 'Mobile', phone: '(305) 555-6789', texts: true, calls: true }], relationships: ['Child of [Bill Reed]'] },
  { id: 'stone', name: 'Ella Stone', type: 'Adult', contact: [{ label: 'Work', email: 'ella.stone@gmail.com' }, { label: 'Mobile', phone: '(415) 555-7890', texts: true, calls: false }], relationships: ['Member of couple [Ella S. & Ryan S.]', 'Client portal access for [Ryan Stone]'] },
  { id: 'tremblay', name: 'Kevin Tremblay', type: 'Adult', contact: [{ label: 'Work', email: 'k.tremblay@bell.ca' }, { label: 'Mobile', phone: '(650) 555-0187', texts: true, calls: true }], relationships: ['Parent of [Zoe Tremblay]', 'Client portal access for [Zoe Tremblay]'] },
  { id: 'venkatesh', name: 'Priya Venkatesh', type: 'Adult', contact: [{ label: 'Home', email: 'priya.v@outlook.com' }, { label: 'Mobile', phone: '(408) 555-3321', texts: true, calls: true }], relationships: ['No relationships'] },
  { id: 'ward', name: 'Mason T. Ward', type: 'Adult', contact: [{ label: 'Home', email: 'mason.ward@gmail.com' }, { label: 'Mobile', phone: '(909) 497-9954', texts: true, calls: true }], relationships: ['Partner of [Jane Ward]', 'Parent of [Julian Ward]'] },
  { id: 'yilmaz', name: 'Hannah Yilmaz', type: 'Adult', contact: [{ label: 'Work', email: 'h.yilmaz@gmail.com' }, { label: 'Mobile', phone: '(510) 555-9012', texts: true, calls: true }], relationships: ['Parent of [Emma Yilmaz]', 'Client portal access for [Emma Yilmaz]'] },
];

/** Mason, the client the navigation opens. The same adult as his list row. */
export const MASON = {
  name: 'Mason T. Ward',
  firstName: 'Mason',
  status: 'Active',
  type: 'Adult',
  born: '12/7/1990 (35)',
  phone: '(909) 497-9954',
  email: 'mason.ward@gmail.com',
  partner: 'Jane Ward',
  dependent: 'Julian Ward',
  tabs: ['Overview', 'Billing', 'Measures', 'ePrescribe', 'Files', 'Assignments'],
  /** Two-week assessments; the last point is Aug 31, the week before today. */
  measures: [
    { id: 'gad7', name: 'GAD-7', note: 'Incomplete...', color: 'red', points: [[173, 320], [230.2, 333], [287.3, 322], [344, 320], [401, 338], [458, 361]], path: 'M 172.00 319.52 C 193.72 329.46 207.43 332.56 230.90 332.86 C 254.08 333.15 266.44 323.97 289.35 321.30 C 311.45 318.73 323.41 316.35 346.24 319.52 C 369.68 322.77 381.98 329.73 404.45 337.88 C 422.88 344.58 437.27 357.98 462.00 361.00', projection: 360.44 },
    { id: 'phq9', name: 'PHQ-9', note: 'Incomplete...', color: 'green', points: [[173, 367], [230.7, 380], [287.3, 375], [344, 373], [400.7, 375], [457.8, 382]], path: 'M 172.00 367.00 C 199.27 375.25 207.84 379.36 231.42 380.69 C 253.37 381.93 265.56 376.42 287.51 374.89 C 310.51 373.29 323.44 372.84 346.48 372.87 C 368.72 372.90 381.22 373.14 403.42 374.89 C 425.97 376.67 438.45 380.09 461.00 382.00', projection: 382.13 },
    { id: 'brwai', name: 'BR-WAI', note: 'Low alliance', color: 'blue', points: [[173, 424], [297.5, 406], [422, 404]], path: 'M 173.00 424.00 C 222.16 414.14 249.49 410.20 299.02 406.36 C 348.47 402.54 376.46 402.11 426.00 404.40' },
  ],
  axis: [{ label: 'Jun 22', x: 173 }, { label: 'Jul 20', x: 287 }, { label: 'Aug 17', x: 401 }, { label: 'Today', x: 508 }],
  history: {
    date: 'Aug 31',
    entries: [
      { title: 'Diagnosis and treatment plan', time: '3:52 PM', lock: true, lines: ['Diagnosis: F41.1 - Generalized anxiety disorder', 'Treatment Plan: [Show details]'] },
      { title: 'Questionnaire', time: '2:59 PM', lines: ['Patient Health Questionnaire-9 (PHQ-9)'] },
      { title: 'Appointment #12', time: '2:00 PM', lines: ['CPT: 90837'] },
      { title: 'Progress note', small: true, lock: true, lines: ['The client has made significant progress'] },
    ],
  },
} as const;

/** The sidebar's recently viewed clients; opening Mason puts him first. */
export const RECENT = {
  list: [
    { name: 'Jamie Appleseed', phone: '(909) 899-8454' },
    { name: 'Olivia Mitchell', phone: '(650) 555-8765' },
    { name: 'James Nakamura', phone: '(773) 555-4321' },
  ],
  profile: [
    { name: 'Mason T. Ward', phone: '(909) 497-9954' },
    { name: 'Jamie Appleseed', phone: '(909) 899-8454' },
    { name: 'Olivia Mitchell', phone: '(650) 555-8765' },
  ],
} as const;

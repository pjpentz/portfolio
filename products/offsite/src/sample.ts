import type { Day } from './Cover.tsx';
import type { Day as GuideDay } from './Guide.tsx';

/** The trip as the itinerary shows it: one record every offsite scene reads. */
export const offsiteTrip = {
  eyebrow: 'Practice Insights 2026',
  title: 'Denver offsite',
  dates: 'Nov 16–19',
  place: 'The Oxford Hotel',
  days: [
    { date: 'Mon 16', title: 'Arrive', note: 'Check in 4 pm', color: 'sky' },
    { date: 'Tue 17', title: 'Day 1', note: 'Carne 5:30', color: 'mint' },
    { date: 'Wed 18', title: 'Day 2', note: 'Work & Class 5:30', color: 'sun' },
    { date: 'Thu 19', title: 'Depart', note: 'Check out by noon', color: 'coral' },
  ] satisfies Day[],
  /** Tuesday, the workshop day: tagged Today on the cover. */
  today: 1,
} as const;

export const guideNav = ['Mon', 'Tue', 'Wed', 'Thu', '|', 'Meals', 'Travel rules', 'Good to know'] as const;

/**
 * Monday and Tuesday as the itinerary shows them. Two agenda lines are
 * changed, because the originals name the unreleased product the workshop
 * explored. The original lines are in docs/private/projects/analytics-offsite.md.
 */
export const guideDays: readonly GuideDay[] = [
  {
    id: 'mon', color: 'sky', kicker: 'Arrive', title: 'Monday, Nov 16',
    place: { icon: 'train', title: 'Train to the hotel', text: 'Take the A Line to Union Station, the last stop, then walk 2 min to the hotel. 37 min, $10.', acts: [] },
    moment: { time: '5:30 pm', tagline: 'Optional', icon: 'beer', title: 'Wynkoop Brewing', text: 'Colorado’s first brewpub, a block from the hotel', acts: [{ icon: 'menu', label: 'See the menu' }, { icon: 'walk', label: 'Walking directions', value: '3 min' }] },
  },
  {
    id: 'tue', color: 'mint', kicker: 'Day 1', title: 'Tuesday, Nov 17',
    place: {
      icon: 'building', title: 'WeWork Tabor Center', room: 'Boardroom 26F', text: '1200 17th St, 26th floor. Check in at the WeWork front desk. Coffee and Wi-Fi are there.',
      acts: [{ icon: 'walk', label: 'Walking directions', value: '7 min' }, { icon: 'drive', label: 'Driving directions', value: '2 min' }],
    },
    rows: [
      { time: '9:00 am', what: 'Kickoff', who: 'Luke' },
      { time: '9:15 am', what: 'Squad retrospective / How we work', who: 'Ricardo' },
      { time: '10:15 am', what: 'Break', brk: true },
      { time: '10:30 am', what: 'AI direction', who: 'Luke' },
      { time: '11:45 am', what: 'Lunch on your own', sub: 'Back by 1:15', jump: 'Lunch spots nearby' },
      { time: '1:15 pm', what: 'Metric landscape and dependencies', who: 'Luke' },
      { time: '2:00 pm', what: 'Break', brk: true },
      { time: '2:15 pm', what: 'Hands-on session: AI workshop', who: 'PJ' },
      { time: '4:30 pm', what: 'Wrap', who: 'Luke' },
    ],
    moment: { time: '5:30 pm', tagline: 'Team dinner', icon: 'steak', title: 'Carne', text: 'Steakhouse in RiNo with plenty of non-steak mains', acts: [{ icon: 'menu', label: 'See the menu' }, { icon: 'drive', label: 'Driving directions', value: '7 min' }] },
  },
];

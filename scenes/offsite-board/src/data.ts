// The workshop board's words, from Patrick's FigJam board (denver-offsite-2026-
// workshop) and its text in the workshop repo (see docs/private/projects/
// analytics-offsite.md). Group 2 was Patrick's own pair, on Practice 2 (Alamo
// Placita Counseling, made up). The feedback notes and takeaways are the
// team's own words, trimmed. Nothing here names the product the workshop
// explored: where the board named it, this says "the AI".

/** Group 4, on Practice 1: the same made-up practice as the agent highlight, and their notes are on the board. */
export const GROUP = { title: 'Group 4', people: 'Steven + Maximiliano', practice: 'Plaza Bridge Counseling', city: 'Kansas City, MO' };

/** The board's own intro and plan, with the product's name left out. */
export const INTRO = { title: 'What is this workshop?', lines: ['This afternoon you’ll play the owner of a therapy practice.', 'You’ll talk to an AI that can read all of the practice’s records.'] };
export const PLAN = [
  { time: '2:25', what: 'Set up and get oriented', color: 'sky' },
  { time: '2:35', what: 'Round 1 · Be the owner', color: 'sun' },
  { time: '3:10', what: 'Round 2 · Make it better', color: 'coral' },
  { time: '3:40', what: 'Share what you made', color: 'violet' },
] as const;

export const ROUND_1 = { time: '2:35', title: 'Round 1', length: '30 min', task: 'Be the owner. Start with the prompt, dig in, and notice what you like and don’t.' };
export const PROMPT = 'We’re fuller than ever and I nearly missed payroll last month. I think we need more clients.';

/** One of Group 4's stickies from Round 1. */
export const MOMENT = 'It said late claims are lost. I doubted it. It checked the contracts and agreed it was an assumption.';

/** Group 4's feedback card, from the board. */
export const LIKED = 'Gives the answer first, with numbers from the records.';
export const DISLIKED = 'Did not ask me for the information it needed.';

export const COVER = { title: 'Done with Round 1?', body: 'Drag this cover off to see the story behind your practice.' };
export const STORY = {
  title: 'The story behind your practice',
  quote: '“It didn’t need more clients. It wasn’t getting paid for work it had already done.”',
  answer: 'Billing fell behind after the biller left in June, and about $35k of insurance money is stuck.',
};

export const ROUND_2 = { time: '3:10', title: 'Round 2', length: '30 min', task: 'Pick what bugged you and make it better.' };

/**
 * The takeaways wall, every group's, as the team left them on the board, with
 * typos fixed and the long ones trimmed. Left out: one empty sticky, one cut
 * off mid-word, and, in one note, the product's name. Each has a small offset
 * so the wall reads as stuck up by hand. Flat, as FigJam draws stickies (Patrick, November 30).
 */
export const TAKEAWAYS = [
  { text: 'We’ve focused a lot on clients and their metrics. Track the people who run the business too: clinicians who are overworked or under pressure.', by: 'Shaul', dx: 0, dy: 6 },
  { text: 'Focus on storytelling with the data. Even when things are fine, dig into why, and tell visual stories with the key points.', by: '', dx: 10, dy: -4 },
  { text: 'Make the AI trustworthy: data-backed statements, clear labels for fact and estimate, questions when information is missing.', by: 'Jhonatan', dx: -6, dy: 10 },
  { text: 'Given the right context, a general prompt asking for errors or areas of concern works. Let the robot cook.', by: 'Ricardo', dx: 4, dy: -8 },
  { text: 'The AI can look confident. Should it be, when the answer isn’t straight? Should it suggest alternatives?', by: 'Patrick', dx: -8, dy: 2 },
  { text: 'Asking without the right context gets answers that aren’t useful. AI can help owners understand what the numbers mean and what to do.', by: '', dx: 8, dy: 12 },
  { text: 'Temperature plays a big role when we analyze factors beyond the practice’s finances.', by: 'Ernesto', dx: -2, dy: -6 },
  { text: 'Giving it access to create reports and tools is super powerful for solving problems.', by: 'Patrick', dx: 6, dy: 4 },
] as const;

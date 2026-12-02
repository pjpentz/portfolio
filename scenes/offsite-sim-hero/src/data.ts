// The three simulated practices of the workshop, each owner's opening line
// from its persona card, and the start of an answer condensed from its answer
// key (paths in docs/private/projects/analytics-offsite.md). All made up.

export type Pass = {
  folder: string;
  session: string;
  question: string;
  headline: string;
  findings: readonly { text: string }[];
  chart?: { title: string; bars: readonly { label: string; value: number }[] };
};

export const PASSES: readonly Pass[] = [
  {
    folder: 'plaza-bridge-counseling',
    session: 'Missed payroll, more clients?',
    question: 'We’re fuller than ever and I nearly missed payroll last month. I think we need more clients.',
    headline: 'The records point to a billing problem, not a demand problem.',
    findings: [
      { text: 'Since your biller left in June, 555 insurance sessions were never billed.' },
      { text: 'On October 1, payroll, rent and your draw left $4,528 in the bank.' },
    ],
    chart: {
      title: 'Insurance sessions never billed, June to Nov 15',
      bars: [{ label: 'Jun', value: 27 }, { label: 'Jul', value: 201 }, { label: 'Aug', value: 97 }, { label: 'Sep', value: 68 }, { label: 'Oct', value: 66 }, { label: 'Nov', value: 96 }],
    },
  },
  {
    folder: 'alamo-placita-counseling',
    session: 'Hire another clinician?',
    question: 'We’re doing fine and I have a waitlist. Should I hire another clinician, and can I afford to?',
    headline: 'A new clinician would add less than you’d expect.',
    findings: [
      { text: 'The practice keeps about $208k a year from its clinicians, and spends about $212k running.' },
      { text: 'What’s left for you, about $123k, is close to what your own sessions bring in.' },
    ],
  },
  {
    folder: 'harrison-west-therapy-group',
    session: 'Anything to watch?',
    question: 'Honestly I think we’re doing fine. But take a look and tell me if there’s anything I should be paying attention to.',
    headline: 'The totals look fine. Underneath, two clinicians are drifting in different ways.',
    findings: [
      { text: 'Collections are up 3% on last year, and weekly sessions are steady.' },
      { text: 'Retention is lower this year. By clinician, two of them explain most of it.' },
    ],
  },
];

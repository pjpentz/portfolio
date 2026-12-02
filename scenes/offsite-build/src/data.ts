// How Patrick built the simulated practices in about two days, from his
// account (docs/private/projects/analytics-offsite.md, "How it was built").
// Each step names who did it, so the figure says plainly that the build ran
// on Claude, with Codex reviewing (Patrick, November 30). Written for someone
// with no context: what each one did, in plain words.

export type Step = { who: string; did: string; tone: 'me' | 'claude' | 'codex' | 'tester' | 'result' };

export const STEPS = {
  idea: { who: 'Me, with Claude Opus', did: 'Shaped the idea, then gathered our demo account’s reports, the Help Center and every metric’s definition', tone: 'me' },
  planner: { who: 'Claude Fable 5.2, the planner', did: 'Designed three practices, each hiding a problem, and ran the build', tone: 'claude' },
  builder: { who: 'Claude Opus 5.5, the builder', did: 'Made about four years of records for each and tested that they agree', tone: 'claude' },
  reviewer: { who: 'Codex, the reviewer', did: 'Checked at milestones that the records and stories hold together', tone: 'codex' },
  tester: { who: 'Another model, the tester', did: 'Used each practice as a workshop group would, and reported what broke for the builder to fix', tone: 'tester' },
  result: { who: 'Three simulated practices', did: 'Ready for the workshop', tone: 'result' },
} as const satisfies Record<string, Step>;

/** The connectors' labels. */
export const LOOPS = {
  stuck: 'Stuck? Ask the planner',
} as const;

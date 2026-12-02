// The Slop machine in After hours: small tools Patrick built for his own work,
// most of them while building this portfolio. Names and one-liners approved
// October 8, 2026 (docs/context/site/slop-machine.md). Each tool's clip is a
// short recording of the real app with sample data, in content/media/slop.

export type SlopTool = {
  id: 'todos' | 'saves' | 'photo-curator' | 'app-library' | 'ai-usage' | 'design-generator';
  name: string;
  /** A one-liner, off the page since November 6, 2026; Patrick may bring them back. */
  line: string;
  /** What the recording shows, for screen readers. */
  description: string;
  /**
   * Also recorded in the app's dark mode, as <id>-dark.mp4 and <id>-dark.avif, and
   * played while the page is dark. AI usage has only a dark look of its own; its
   * light take wears one drawn for the clip.
   */
  dark?: true;
};

const tools: (SlopTool & { recorded: boolean })[] = [
  // The page's order (Patrick, December 1, 2026): the design generator first, then
  // the tools without a chat, then the two chat clips, so clips that open the same
  // way don't sit side by side.
  // Recorded December 1, 2026, in both themes from one run. Appa's workspace needs a
  // sign-in, so the clip replays its real output (its own design prompt on Claude
  // Opus 5.5, on Patrick's Claude subscription) on a plain canvas instead of in Appa's UI.
  { id: 'design-generator', dark: true, name: 'Design generator', line: 'One prompt, a few layouts side by side', recorded: true, description: 'Design generator: in a chat, Claude is asked for three layouts for the SimplePractice redesign case study. Three full pages stream onto a canvas side by side: an editorial long read, a split layout with a sticky table of contents, and a dark bento grid. Then the split layout is opened up close.' },
  { id: 'app-library', dark: true, name: 'App library', line: 'Every project I’ve built, in one place', recorded: true, description: 'App library: the grid of projects with favorites on top, then the Tools you built and Websites sections, then everything as a list.' },
  { id: 'todos', dark: true, name: 'To-dos', line: 'A kanban board for the things I keep forgetting', recorded: true, description: 'To-dos, a kanban board: Pick archive images and then Order the photos are dragged from In Progress to Done, and the Done column celebrates each one.' },
  { id: 'ai-usage', dark: true, name: 'AI usage', line: 'How much Codex and Claude I really use', recorded: true, description: 'AI usage: plan limits, token totals and daily bars for the week, shown for both tools, then Codex alone, then Claude alone.' },
  // Recorded October 9, 2026, again December 1 with a wide opening, on sample photos
  // generated for the clip, never Patrick's own.
  { id: 'photo-curator', dark: true, name: 'Photo curator', line: 'Finds the keepers in my camera roll', recorded: true, description: 'Photo curator: in a chat beside the curator, Claude is asked to pick the keepers from last week’s photos. It syncs 17 photos and finds 6 moments, which appear in the curator with each moment’s near-identical shots side by side. Then it compares them, and a drafted keeper is selected in each. The other moments are a latte, a mountain lake, a picnic, wildflowers and a rainy street. Up close on the beach photos, the reason for the pick opens and the pick is saved.' },
  // Recorded October 9, 2026, again December 1 opening on the app: beside Saves, a chat
  // asks Claude for the board, and it fills in as Claude works.
  { id: 'saves', dark: true, name: 'Saves', line: 'Where my references live, sorted for me', recorded: true, description: 'Saves: the app is open on a board of shader experiments, and in a chat beside it Claude is asked to pull the ones that could work on this portfolio into a new mood board. It reads the homepage and creates the board, which appears in the sidebar. The board opens and fills in with 13 of the generated concepts in four sections: light and refraction, threads, water and pearl, and grain.' },
];

/** The tools on the machine and the page: those with a recording. */
export const slopTools: SlopTool[] = tools.filter(tool => tool.recorded);

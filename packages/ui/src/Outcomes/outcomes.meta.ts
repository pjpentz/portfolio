import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Outcomes',
  // Designed in code on October 8, 2026; drawn in Figma on December 1, 2026.
  figma: { node: '403:2177' },
  purpose: 'A project’s results as a highlight: a small bento of cards. The headline result leads with a goal bar and the result running past it, two more results sit under it, and a quote fills the column beside them. The bars hold still.',
  use: ['The last highlight of a case study with confirmed results, such as MBC'],
  avoid: ['Unconfirmed numbers', 'Repeating the results in the story'],
  behaviors: [],
  uses: ['QuoteCard'],
};

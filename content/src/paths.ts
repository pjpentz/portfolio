// The project URLs to prerender, in the home page order. The build config
// imports this file alone (@portfolio/content/paths), so it never loads page copy.
export const projectSlugs = ['saywave', 'mbc', 'gummygrab', 'simplepractice-redesign', 'practice-simulator'] as const;
export type ProjectSlug = (typeof projectSlugs)[number];

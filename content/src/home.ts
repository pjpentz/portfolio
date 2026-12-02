// Home page copy, from the Figma Home page (Pages → Home / Desktop / Light).
import { plainText, resume, yearRange, yearsInProduct } from './resume.ts';

export const hero = {
  /** Line breaks are deliberate: the headline sets each phrase on its own line. */
  title: 'Product\ndesign',
  subtitle: 'that\nyou can\ncount on',
  /** While music plays, the type is something to play with (Patrick, October 9, 2026). */
  musicSubtitle: 'that\nyou can\nplay with',
};

export const about = {
  bio: ['Designs with pixels', 'Builds with tokens', 'Achieves with teams'],
  portraitAlt: 'Patrick Pentz with his family',
  /**
   * The portrait's Easter egg: each hover shows the next of these photos of the
   * people who matter to Patrick. File names in content/media/moments, square,
   * at least 336px (three times the portrait), with location data stripped.
   * Empty on purpose: the family photo became the portrait itself, with no hover
   * (Patrick, November 30, 2026).
   */
  moments: [] as string[],
};

export type Role = {
  company: string;
  role: string;
  dates: string;
  /** One bullet per item. */
  details: string[];
};

/**
 * The home page's experience rows, from the resume, so the two never disagree.
 * The header's duration counts whole years in product.
 */
export const experience = {
  duration: `${yearsInProduct()} yrs`,
  roles: resume.companies.flatMap(({ company, roles }) =>
    roles.map(({ role, start, end, highlights }) => ({ company, role, dates: yearRange(start, end), details: highlights.map(plainText) })),
  ) satisfies Role[],
};

export const footer = {
  credit: 'Vibe coded with care',
};

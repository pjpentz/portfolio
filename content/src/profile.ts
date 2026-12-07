// Who the site is about and where the header, About and footer link. Shared by
// the site, and later the resume and the Markdown profile.

/**
 * The resume PDF's file name, which is also its address on the site, so every
 * browser saves it under Patrick's name (a host's Content-Disposition header
 * names the file after its address, and browsers trust that over a link's
 * download name). /resume.pdf, its first address, redirects here (vercel.json).
 */
const resumeFile = 'Patrick-Pentz-Resume.pdf';

export const profile = {
  name: 'Patrick Pentz',
  /** The site's address: canonical URLs, link previews and the sitemap start here. */
  site: 'https://pjpentz.com',
  linkedin: 'https://www.linkedin.com/in/pjpentz/',
  /** Printed from the /resume page by tools/resume-pdf.ts into apps/site/public. */
  resume: `/${resumeFile}`,
  /** The name the PDF downloads under, and its title. */
  resumeFile,
  /** The resume as a page, which the PDF is printed from. */
  resumePage: '/resume',
};

/**
 * Whether the Figma design file is shared for viewing. When it is, the footer
 * has a Figma button and the design system page links each component to it.
 * On since December 1, 2026, when the file was cleaned up and brought in line
 * with the site (Patrick asked for the link at the bottom of the footer).
 */
export const figmaShared = true;

/**
 * The footer's IconButtons, in Figma order. A link without an href is left
 * out rather than shipped broken (Patrick, October 9, 2026: the footer gets
 * GitHub and the design system now).
 * - github: the public copy of this site's source, pjpentz/portfolio, which
 *   tools/publish.ts makes (Patrick, December 1, 2026). It 404s until he makes
 *   that repo public.
 * - figma: the design file, while it's shared for viewing.
 * - designSystem: the design system page.
 * The labels read as actions (Patrick, December 1, 2026).
 */
export const footer = {
  credit: 'Vibe coded with care',
};

export const footerLinks: { icon: 'github' | 'figma' | 'pencil-ruler'; label: string; href: string | null }[] = [
  { icon: 'github', label: 'View source on GitHub', href: 'https://github.com/pjpentz/portfolio' },
  { icon: 'figma', label: 'View Figma file', href: figmaShared ? 'https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio' : null },
  { icon: 'pencil-ruler', label: 'View design system', href: '/design-system' },
];

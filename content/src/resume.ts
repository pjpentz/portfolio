// Patrick's career, the one source for the resume page (and its PDF) and the
// home page's experience rows. The wording is Patrick's own, from his resume
// frames in Figma (PDF 328:1126 and Page 368:4300 in the portfolio file),
// November 30, 2026. Change it there first, then here, word for word. Bullets
// carry no closing period; the summary does.

import { profile } from './profile.ts';

/** A month as YYYY-MM. */
type Month = `${number}-${number}`;

/**
 * Words in a line that link somewhere. A null href is a link still to come: the
 * words show as plain text until it's set (Saywave's page, for one).
 */
export type ResumeLink = { text: string; href: string | null };

/** A line of the resume: plain text, or text with links in it. */
export type ResumeText = string | (string | ResumeLink)[];

/** The line's words alone, for the home page and page descriptions. */
export function plainText(line: ResumeText): string {
  return typeof line === 'string' ? line : line.map(part => (typeof part === 'string' ? part : part.text)).join('');
}

export type ResumeRole = {
  role: string;
  start: Month;
  /** Null while it's his job now. */
  end: Month | null;
  /** The role's bullets. The home page shows them as the row's bullets too, without links. */
  highlights: ResumeText[];
};

export type ResumeCompany = { company: string; about: string; roles: ResumeRole[] };

/** A side project: its name, its years and one line. Names aren't links; words in the line can be. */
export type ResumeProject = { name: string; years: string; text: ResumeText };

/**
 * The portfolio's address as the PDF's Portfolio link, top right, uses it:
 * the site's address without https, from profile.site. Null hides the link.
 */
const portfolio: string | null = new URL(profile.site).host;

export const resume = {
  headline: 'Senior Product Designer',
  summary: 'I’ve spent 12 years designing products, some used by millions, and now I can’t stop building with AI.',
  location: 'San Bernardino, CA',
  /** The location opens the city in a map. */
  locationHref: 'https://www.google.com/maps/place/San+Bernardino,+CA',
  email: 'pjpentz54@gmail.com',
  /** As the contact line prints it. */
  linkedin: 'linkedin.com/in/pjpentz',
  portfolio,
  companies: [
    {
      company: 'SimplePractice',
      about: 'Practice software for therapists',
      roles: [
        {
          role: 'Senior Product Designer',
          start: '2022-10',
          end: null,
          highlights: [
            ['Led design for SimplePractice’s ', { text: 'business intelligence suite', href: 'https://www.simplepractice.com/features/reports/' }, ', adopted by over 60% of large practices in its first month'],
            ['Designed ', { text: 'measurement-based care', href: 'https://www.simplepractice.com/features/measurement-based-care/' }, ', reaching 4x the adoption goal across millions of clients'],
            'Set the structure and flow for the first Year in Review, reused across three annual customer recaps',
            'Refreshed the notification center, simplifying messages and creating reusable patterns adopted across teams',
            'Extended the clinician iPhone app to iPad, improving navigation, layout, and core workflows',
          ],
        },
        {
          role: 'Product Designer',
          start: '2021-01',
          end: '2022-10',
          highlights: [
            'Designed customizable image galleries and color themes for clinicians’ practice websites',
            'Rebranded the client portal and redesigned client emails to match SimplePractice’s therapist directory',
          ],
        },
      ],
    },
    {
      company: 'Liferay',
      about: 'Digital experience platform',
      roles: [
        {
          role: 'Product Designer',
          start: '2018-10',
          end: '2021-01',
          highlights: [
            'Redesigned the Help Center and customer portal, improving self-service and reducing support tickets by 35%',
            'Designed a drag-and-drop search builder that let content managers customize website search without writing code',
            'Designed version-management workflows for Liferay’s content staging tool, letting teams compare changes, resolve conflicts, and restore earlier versions',
          ],
        },
        {
          role: 'Associate Product Designer',
          start: '2017-08',
          end: '2018-10',
          highlights: [
            'Redesigned the partner portal to simplify resource access, deal registration, and marketing funding requests',
            'Redesigned marketing pages for the Liferay training program',
          ],
        },
      ],
    },
    {
      company: 'TuMee',
      about: 'Mobile delivery startup',
      roles: [
        {
          role: 'Founding Designer',
          start: '2014-04',
          end: '2017-08',
          highlights: [
            'Partnered with the founders as sole designer across the consumer iOS app, driver app, and dispatch web app',
            'Created the brand identity, website, and launch materials',
          ],
        },
      ],
    },
  ] as ResumeCompany[],
  projects: [
    {
      name: 'Saywave',
      years: '2025–2026',
      // The link to Saywave's page goes in href once it's published.
      text: ['Designed and built a macOS ', { text: 'dictation app', href: null }, ', pairing automatic text cleanup and voice-reactive visualizations with a text pad for editing drafts'],
    },
    {
      name: 'GummyGrab',
      years: '2023',
      text: [
        'Designed, built, and launched a ',
        { text: 'Chrome extension', href: 'https://chromewebstore.google.com/detail/gummygrab/olpfckigcpdaamojgmndbfcnbmkjlohg' },
        ' and ',
        { text: 'Figma plugin', href: 'https://www.figma.com/community/plugin/1268974573188158702/gummygrab' },
        ' for collecting design inspiration, used by about 400 people each week',
      ],
    },
  ] as ResumeProject[],
  /** Rows under Skills. */
  skills: [
    { label: 'Design', items: ['Product design', 'Interaction design', 'Visual design', 'Design systems', 'Data visualization', 'User research', 'AI-assisted coding'] },
    { label: 'Tools', items: ['Figma', 'Claude Code', 'Codex', 'Cursor', 'Maze', 'Antigravity'] },
  ],
  /** Before product work, under Earlier. */
  earlier: {
    title: 'Freelance',
    years: '2011–2015',
    text: 'Designed fan merch for YouTube creator Deshawn Raw, photographed festivals, and produced music videos',
  },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Oct 2022" from 2022-10. */
export function monthLabel(month: Month): string {
  const [year, index] = month.split('-');
  return `${MONTHS[Number(index) - 1] ?? ''} ${year}`;
}

/** "2022–Now", "2021–22" or "2018–21", as the home page's rows show a role's years. */
export function yearRange(start: Month, end: Month | null): string {
  const from = start.slice(0, 4);
  if (!end) return `${from}–Now`;
  const to = end.slice(0, 4);
  return to === from ? from : `${from}–${to.slice(2)}`;
}

/** Whole years in product, from the first role's start to today. */
export function yearsInProduct(today = new Date()): number {
  const starts: string[] = resume.companies.flatMap(c => c.roles.map(r => r.start));
  const first = starts.sort()[0] ?? '2014-04';
  const [year, month] = first.split('-').map(Number);
  return Math.floor((today.getFullYear() * 12 + today.getMonth() + 1 - ((year ?? 2014) * 12 + (month ?? 4))) / 12);
}

// The Archive in After hours: more of Patrick’s work, old and new. Curated on
// October 6 to 8, 2026 from the 2020, 2022 and 2024 portfolios: a lead image,
// then one to four short sections, quotes set as text. Each image is a polished
// export of the Figma frame named in apps/site/app/lab/after-hours/archive-picks.ts,
// saved as content/media/archive/<file>.avif.

import type { DemoId } from './projects.ts';

export type ArchiveImage = {
  file: string;
  alt: string;
  /**
   * Art fills its frame edge to edge; a screen sits inset on the card surface;
   * bleed is a composition of screens that runs off the card's edges, on the
   * card's own surface.
   */
  kind?: 'screen' | 'art' | 'bleed';
  /** More room around a screen that would otherwise fill its card. */
  inset?: 'roomy';
  /** A short label above the screen, such as which version it is. */
  caption?: string;
  /** In a gallery, a square cell instead of 3:2, for a portrait framed tight. */
  shape?: 'square';
};

/**
 * A coded scene from the site's demo registry, played on its 4:3 card like a
 * project's highlight. `frozen` holds it on one frame, for a figure such as a
 * spreadsheet, with no Play button.
 */
export type ArchiveDemo = { demo: DemoId; label: string; frozen?: boolean };

export type ArchiveBlock =
  | { images: ArchiveImage[] }
  | { quotes: { text: string; who: string }[] }
  /** A short silent loop of the work in use, with its first frame as the poster. */
  | { video: ArchiveVideo }
  /**
   * Photos in one card, on an even grid of 3:2 cells, for a set that reads as one
   * body of work. Screens in a grid, such as a flow's slides, keep the screens'
   * edge and shadow. A caption above labels the whole set, such as which version
   * it is; a credit below names who made what's in it.
   */
  | { gallery: ArchiveImage[]; columns: 2 | 3; caption?: string; credit?: string }
  /**
   * Shorter pieces stacked in a narrower column beside one tall piece, so a
   * mix of shapes sits as one block (Patrick, October 30, 2026). The first in the
   * stack grows to meet the tall one's height, with its piece centred in the
   * extra space. `side: 'left'` puts the tall piece on the left, for a page that
   * leads its section.
   */
  | { stack: ArchiveImage[]; beside: ArchiveImage; side?: 'left' }
  /** A coded scene, for work that's shown best live, in either theme (the offsite trip guide, November 30, 2026). */
  | ArchiveDemo;

export type ArchiveVideo = {
  /** The MP4 and its poster in content/media/archive. */
  file: string;
  poster: string;
  width: number;
  height: number;
  /** Names the clip in its Play and Pause buttons. */
  label: string;
  /** What the loop shows, for screen readers. */
  description: string;
};

/**
 * How a project's thumbnail sits in its card in the Archive list:
 * - contain: the whole image, inside the card's padding
 * - top: fills the card's width and runs off its bottom edge, for tall screens
 * - phone: a phone in the middle, running off the bottom edge
 */
export type ArchiveThumbFit = 'contain' | 'top' | 'phone';

/**
 * tools/archive-thumbs.ts makes each thumbnail from `from`, a file in
 * content/media/archive, or the lead image without it.
 */
export type ArchiveThumbnail = { from?: string; fit?: ArchiveThumbFit };

export type ArchiveSection = { title?: string; blocks: ArchiveBlock[] };

export type ArchiveTab = 'product' | 'personal' | 'freelance';

export type ArchiveProject = {
  id: string;
  title: string;
  /** In previous/next navigation on phones, where the full title would wrap (Patrick, October 30, 2026). */
  shortTitle?: string;
  company: string;
  year: string;
  /** One line, like a project summary: what it was and for whom. */
  line: string;
  tab: ArchiveTab;
  sections: ArchiveSection[];
  /** How the Archive list's thumbnail is made, when the lead image as a whole isn't the right one. */
  thumbnail?: ArchiveThumbnail;
  /** A link out in the intro, as a project's button. Left out until it has an href. */
  link?: { label: string; href: string | null };
};

/** What the Archive's tabs filter by: everything, or one kind of work. */
export type ArchiveFilter = 'all' | ArchiveTab;

/**
 * All comes first and opens by default (Patrick, October 9, 2026); the kinds
 * of work follow as their own tabs.
 */
export const ARCHIVE_TABS: { id: ArchiveFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'product', label: 'Product work' },
  { id: 'personal', label: 'Personal' },
  { id: 'freelance', label: 'Freelance' },
];

/** The order All lists the kinds in: personal projects first, then product work, then freelance. */
const ALL_ORDER: readonly ArchiveTab[] = ['personal', 'product', 'freelance'];

const shot = (file: string, alt: string): ArchiveImage => ({ file, alt });
const art = (file: string, alt: string): ArchiveImage => ({ file, alt, kind: 'art' });
const bleed = (file: string, alt: string): ArchiveImage => ({ file, alt, kind: 'bleed' });
const roomy = (image: ArchiveImage): ArchiveImage => ({ ...image, inset: 'roomy' });
const labeled = (caption: string, image: ArchiveImage): ArchiveImage => ({ ...image, caption });
const images = (...list: ArchiveImage[]): ArchiveBlock => ({ images: list });
const gallery = (columns: 2 | 3, ...list: ArchiveImage[]): ArchiveBlock => ({ gallery: list, columns });
/** A grid with one label above it, such as which version the set is. */
const labeledGallery = (caption: string, columns: 2 | 3, ...list: ArchiveImage[]): ArchiveBlock => ({ gallery: list, columns, caption });
/** A grid with a credit below it, for work in it that someone else made. */
const creditedGallery = (credit: string, columns: 2 | 3, ...list: ArchiveImage[]): ArchiveBlock => ({ gallery: list, columns, credit });
const stack = (beside: ArchiveImage, ...list: ArchiveImage[]): ArchiveBlock => ({ stack: list, beside });
/** A stack with the tall piece on the left, for a page that leads its section. */
const leftOf = (beside: ArchiveImage, ...list: ArchiveImage[]): ArchiveBlock => ({ stack: list, beside, side: 'left' });
const square = (image: ArchiveImage): ArchiveImage => ({ ...image, shape: 'square' });

export const archive: ArchiveProject[] = [
  {
    // The trip guide from the analytics offsite, split from the AI practice
    // simulator page (Patrick, November 30, 2026). First in the Archive.
    id: 'offsite-trip-guide',
    title: 'Offsite trip guide',
    shortTitle: 'Trip guide',
    company: 'SimplePractice',
    year: '2026',
    line: "A trip guide for my team's offsite, built as a Claude artifact in a day",
    tab: 'personal',
    // The phone at the guide's opening, drawn from the studio's still view on a
    // see-through background (December 1, 2026).
    thumbnail: { from: 'sources/offsite-phone.png', fit: 'phone' },
    // A public copy of the guide, with the agenda's product labels changed. The original stays private to the team.
    link: { label: 'View guide', href: 'https://claude.ai/artifact/11xTt4XqBtXnJq1EoJqN9Q' },
    sections: [
      { blocks: [{ demo: 'offsite-guide', label: 'Offsite trip guide on a phone' }] },
      { title: 'Easter eggs', blocks: [{ demo: 'offsite-eggs', label: 'Easter eggs' }] },
    ],
  },
  {
    // The MaxDiff survey Patrick built to rank sixteen practice metrics for
    // Analytics (December 8, 2026). A coded replica of the survey leads, then
    // the export script's run and the two sheets it wrote. The respondents
    // sheet stays off the page: it holds customers' contact details and
    // comments. Numbers are the final export of January 3, 2026, 122 completed
    // surveys. scenes/maxdiff-survey/spec.md.
    id: 'maxdiff-survey',
    title: 'MaxDiff survey',
    company: 'SimplePractice',
    year: '2025',
    line: 'A survey I built to find which metrics practice owners care most about',
    tab: 'product',
    // The first question with both picks made, drawn from the studio on a
    // see-through background. The whole card, centred and uncut (Patrick,
    // December 8, 2026).
    thumbnail: { from: 'sources/maxdiff-question.png' },
    sections: [
      { blocks: [{ demo: 'maxdiff-survey', label: 'MaxDiff survey' }] },
      { title: 'Collecting the results', blocks: [{ demo: 'maxdiff-export', label: 'The export script in a terminal', frozen: true }] },
      { title: 'Answers', blocks: [{ demo: 'maxdiff-answers', label: 'Answers sheet', frozen: true }] },
      { title: 'Results', blocks: [{ demo: 'maxdiff-results', label: 'Results sheet', frozen: true }] },
    ],
  },
  {
    // The chart builder Patrick made for his practice insights work, so he could
    // stop drawing charts by hand in Figma (December 10, 2026). A coded replica
    // leads: a pasted row becomes a bar chart, then a line. The column config
    // step and four charts the tool made follow, frozen. Only the tool itself
    // shows; the report sits in a plain window. scenes/chart-builder/spec.md.
    id: 'chart-builder',
    title: 'Chart builder',
    company: 'SimplePractice',
    year: '2026',
    line: 'A quick tool I built for my practice insights work, so I could stop drawing charts by hand in Figma',
    tab: 'product',
    // The bar chart card alone (Patrick, December 10, 2026), drawn from the
    // studio on a see-through background at 549 px wide, so the whole card
    // fills the list's 4:3 thumbnail instead of sitting in it as a strip.
    thumbnail: { from: 'sources/chart-builder-card.png' },
    sections: [
      { blocks: [{ demo: 'chart-builder', label: 'Chart builder' }] },
      { title: 'Setting up the data', blocks: [{ demo: 'chart-builder-columns', label: 'Column config in the Configure data wizard', frozen: true }] },
      { title: 'Charts it made', blocks: [{ demo: 'chart-builder-charts', label: 'Four chart cards the tool made', frozen: true }] },
    ],
  },
  {
    // Patrick designed the flow and layout, with data-based versions of each
    // slide for different practices. Marketing restyled it before launch, keeping
    // the flow (Patrick, December 1, 2026). His cream version leads; the shipped
    // slides close the page, labeled as marketing's. Exported from the End-of-year
    // report Figma file, his design on "Product's design (ARCHIVED)" and the
    // shipped tiles on "2024 design". docs/context/projects/year-in-review.
    id: 'year-in-review',
    title: 'Year in Review',
    shortTitle: 'Year in review',
    company: 'SimplePractice',
    year: '2024',
    line: 'A year-end recap to celebrate each practice’s work',
    tab: 'product',
    sections: [
      { blocks: [images(shot('yir-01', 'The Year in Review opening over the calendar: Hi Amy, your care transformed lives in 2024'))] },
      // The eight slides after the opening, two across so each stays readable on a
      // phone, the summary slide last, and the marketing team's credit below
      // (Patrick, December 1, 2026).
      {
        title: 'The flow',
        blocks: [creditedGallery('Illustrations and photography by the marketing team', 2,
          square(shot('yir-02', 'Therapy minutes, appointments and clients, under a photo of a session')),
          square(shot('yir-03', 'Telehealth and in-person sessions as percentages')),
          square(shot('yir-04', 'Insurance-paid and self-paid appointments, beside a photo of a session')),
          square(shot('yir-05', 'Progress notes and diagnosis and treatment plans written')),
          square(shot('yir-06', 'Four features tried: MBC, color coding, group appointments and snippets')),
          square(shot('yir-07', 'Clinicians and non-clinical staff added to the practice')),
          square(shot('yir-08', 'You made a difference, under a photo of a clinician')),
          square(shot('yir-09', 'Thank you for all that you do, with every number from the year in one list')),
        )],
      },
      // The insurance slide's four versions, by how a practice's clients pay. Each
      // keeps its photo, so none looks half empty (Patrick, December 1, 2026).
      {
        title: 'A version for every practice',
        blocks: [gallery(2,
          square(shot('yir-04', 'Mostly insurance: you made care accessible, one claim at a time, 90% insurance paid')),
          square(shot('yir-10', 'Only insurance: 100% insurance-paid appointments')),
          square(shot('yir-11', 'Mostly self-paid: clients valued your services directly, 90% self-paid')),
          square(shot('yir-12', 'Only self-paid: 100% self-paid appointments')),
        )],
      },
      // Marketing's telehealth and documentation slides, in their own section after
      // the flow. Patrick picked the documentation slide so visitors can compare it
      // with his version in the flow above (December 1, 2026).
      {
        title: 'Shipped',
        blocks: [labeledGallery('Marketing’s restyle', 2,
          square(shot('yir-13', 'The shipped telehealth slide on a green background')),
          square(shot('yir-14', 'The shipped documentation slide on a coral background: you conquered a mountain of documentation')),
        )],
      },
    ],
  },
  {
    // Patrick left the project before it finished; a content designer documented
    // the team's decisions and tuned the copy. The final panel shipped, built in
    // stages. The Before page is a recreation from a soft
    // 2024 screenshot, with sample names for the test accounts, on the "Portfolio
    // recreations" page of the Notification repository Figma file (December 1,
    // 2026). docs/context/projects/notifications.
    id: 'notifications',
    title: 'Notifications',
    company: 'SimplePractice',
    year: '2024',
    line: 'A quieter notifications panel with read states and grouping',
    tab: 'product',
    thumbnail: { fit: 'top' },
    sections: [
      // The panels on their own, without the product's navigation, so their text
      // reads at a useful size (Patrick, December 1, 2026).
      { blocks: [images(
        shot('notif-01', 'The notifications panel, sorted into time sensitive, today and the last seven days, with unread rows in blue'),
        shot('notif-02', 'Three outstanding balances opened from their group'),
      )] },
      { title: 'Before', blocks: [images(shot('notif-03', 'The old Reminders page: a long list of automated reminders, each with a link and a date'))] },
    ],
  },
  {
    id: 'professional-website',
    title: 'Professional Website',
    shortTitle: 'Website',
    company: 'SimplePractice',
    year: '2022',
    line: 'Helped therapists make their website look like their own practice',
    tab: 'product',
    sections: [
      { blocks: [images(shot('spw-01', 'Website editor with a gallery section and its settings panel'))] },
      { title: 'Image gallery', blocks: [images(shot('spw-03', 'Full-screen photo view with a plant in a glass vase'))] },
      { title: 'Hero images', blocks: [images(shot('spw-05', 'Edit image dialog cropping a hero photo'))] },
      // The new colors alone (Patrick, October 10, 2026): the site shows no other
      // project's process yet, so the research line, the vote chart and the logos stay out.
      { title: 'New colors', blocks: [images(shot('spw-10', 'The design panel’s six new colors beside the websites they make'))] },
      { title: 'Accessibility', blocks: [images(shot('spw-15', 'The color picker before and after, with filters and labels'))] },
    ],
  },
  {
    id: 'mobile-app',
    title: 'iPhone and iPad app',
    shortTitle: 'Mobile app',
    company: 'SimplePractice',
    year: '2022',
    line: 'The SimplePractice app redesigned for clinicians on iPhone and iPad',
    tab: 'product',
    sections: [
      { blocks: [images(shot('spapp-01', 'The calendar on an iPad'))] },
      { title: 'iPad', blocks: [images(shot('spapp-03', 'Appointment details on an iPad'))] },
      { title: 'Dark mode', blocks: [images(shot('spapp-05', 'The app in dark mode'))] },
      { title: 'iPhone', blocks: [images(shot('spapp-06', 'Ten iPhone screens: the calendar by day, week, month and schedule, messages, settings, a security checkup, reminders and an appointment'))] },
    ],
  },
  {
    id: 'client-emails',
    title: 'Client Emails Redesign',
    shortTitle: 'Client emails',
    company: 'SimplePractice',
    year: '2021',
    line: 'Warmer, more consistent client emails, and a system teams use to build new ones',
    tab: 'product',
    thumbnail: { fit: 'top' },
    sections: [
      { blocks: [images(shot('emails-02', 'Email asking a client to review documents'), shot('emails-03', 'Payment receipt email'), shot('emails-05', 'Email introducing a new provider'))] },
      { title: 'Mobile', blocks: [images(shot('emails-06', 'Five of the emails at phone width'))] },
      // The whole system as Patrick laid it out (December 2, 2026: the mini design
      // systems go back in for design-system roles, shown whole rather than card by
      // card). The templates built from it are left out; beside three emails and
      // their phone widths they made the section too much.
      { title: 'Design system', blocks: [images(shot('emails-07', 'The email system’s styles and components: type, spacing, buttons, headers, highlighted info, footers and content blocks'))] },
    ],
  },
  {
    id: 'client-portal',
    title: 'Client Portal Rebrand',
    shortTitle: 'Client Portal',
    company: 'SimplePractice',
    year: '2021',
    line: 'The Client Portal refreshed to match Monarch, SimplePractice’s client-facing brand',
    tab: 'product',
    sections: [
      { blocks: [images(shot('portal-01', 'Profile picker in the rebranded portal'))] },
      { title: 'Before', blocks: [images(shot('portal-10', 'The original Client Portal'))] },
      // The taller screen first, as in Before (Patrick, October 31, 2026). Three more
      // screens so the product isn't outweighed by its design system (Patrick,
      // December 2, 2026): sign-in beside booking, then billing with the documents
      // and a form from them stacked beside it, which come out about as tall.
      {
        title: 'After',
        blocks: [
          images(shot('portal-16', 'Instant sign in by email link'), shot('portal-05', 'Request an appointment')),
          leftOf(shot('portal-15', 'Billing and payments, with invoices, statements and account history'), shot('portal-04', 'Documents to complete'), shot('portal-14', 'A questionnaire the client has started')),
        ],
      },
      { title: 'Mobile', blocks: [images(shot('portal-07', 'The portal on a phone'))] },
      // Engineers built from this system, and designers who worked on the portal
      // afterward used it too (Patrick, December 2, 2026). The board is split in
      // two so each part stays a readable size, with its columns top-aligned.
      // He cut the breakpoints and page body cards on December 3: too much for
      // this project.
      // Feedback stays last.
      {
        title: 'Design system',
        blocks: [
          images(shot('portal-11', 'The portal’s foundations and first components: colors, spacing, radius, buttons, breadcrumbs, type and links')),
          images(shot('portal-12', 'More of the portal’s components: inputs, accordions, tables, tabs, checkboxes and toggles, badges and profile pictures')),
        ],
      },
      {
        title: 'Feedback',
        blocks: [{
          quotes: [
            { text: 'New client just sent me an email saying how nice and easy the patient portal was to work with!', who: 'A clinician on Facebook' },
            { text: 'I LOVE the new client portal! It looks so much better, so much cleaner and easier to navigate.', who: 'A clinician in the SimplePractice Community' },
          ],
        }],
      },
    ],
  },
  // Shown again from December 2, 2026, once its mockups were scrubbed of the real
  // customer and teammates (see content/src/archive-media.ts). Patrick asked for it
  // for its original UX.
  {
    id: 'provisioning',
    title: 'Provisioning System Redesign',
    shortTitle: 'Provisioning',
    company: 'Liferay',
    year: '2020',
    line: 'An internal tool for managing customer accounts, subscriptions and licenses',
    tab: 'product',
    sections: [
      { blocks: [images(shot('prov-01', 'An account in the redesigned tool, with subscriptions by product and their support dates beside pinned notes'))] },
      // No Before: the one usable 2020 screenshot looked rough (Patrick, December 2, 2026).
      { title: 'Account details', blocks: [images(shot('prov-02', 'The account’s details, with its code being edited in place'))] },
      { title: 'Adding subscriptions', blocks: [images(shot('prov-03', 'Nine subscriptions added at once, with a row for filling in every row together'))] },
    ],
  },
  {
    id: 'search-builder',
    title: 'Search Query UI Builder',
    shortTitle: 'Search builder',
    company: 'Liferay',
    year: '2020',
    line: 'A drag-and-drop way for content managers to tune site search without code',
    tab: 'product',
    sections: [
      { blocks: [images(shot('search-01', 'Blueprint editor with search fragments and a live preview'))] },
      { title: 'Result rankings', blocks: [images(shot('search-02', 'A result being dragged to a new position'))] },
    ],
  },
  {
    id: 'commerce',
    title: 'Commerce Accelerator Template',
    shortTitle: 'Commerce',
    company: 'Liferay',
    year: '2019',
    line: 'A B2B storefront template for manufacturers, with quote requests for large orders',
    tab: 'product',
    sections: [
      { blocks: [images(shot('commerce-01', 'Product page for a miter saw'))] },
      // The tall category page beside the dealer map and the product family page, so
      // the pair no longer leaves an empty card; the confirmation takes Quotes alone,
      // re-exported sharp at full width (Patrick, October 31, 2026).
      { title: 'Catalog', blocks: [leftOf(shot('commerce-03', 'Power tools category page'), shot('commerce-04', 'Find a dealer map'), shot('commerce-05', 'A product family table with its specs and a quote panel'))] },
      { title: 'Quotes', blocks: [images(roomy(shot('commerce-06', 'Quote request confirmation')))] },
    ],
  },
  {
    id: 'help-center',
    // Shorter, with the resume's number (Patrick, December 2, 2026).
    title: 'Help Center Redesign',
    shortTitle: 'Help Center',
    company: 'Liferay',
    year: '2018',
    line: 'A redesign that cut support tickets by 35%',
    tab: 'product',
    // The final home on its own, running off the card like Notifications; the
    // lead's two pages read too small at thumbnail size (Patrick, December 1, 2026).
    thumbnail: { from: 'help-13-3.avif', fit: 'top' },
    sections: [
      { blocks: [images(bleed('help-01', 'The Help Center home, in front of a product page'))] },
      // Labeled Original, V1 and Final (Patrick, October 9, 2026).
      {
        title: 'Evolution',
        blocks: [images(
          labeled('Original', shot('help-13-1', 'The original Customer Portal home, with products as icons')),
          labeled('V1', shot('help-13-2', 'The first Help Center home, with search and products as cards')),
          labeled('Final', shot('help-13-3', 'The final Help Center home, with quick actions under the search')),
        )],
      },
      // Three sections in the order a customer moves through the site: the docs,
      // then releases (downloads beside the release notes and their fix pack
      // highlights), then the Customer Portal they sign in to. The article and two
      // portal pages come from the 2024 case study; the project is the made-up one
      // from Provisioning (Patrick, December 2 and 3, 2026).
      { title: 'Docs', blocks: [images(shot('help-02', 'A product page with its top resources'), shot('help-16', 'A docs article with its section nav and page outline'))] },
      { title: 'Releases', blocks: [images(shot('help-05', 'Product downloads'), shot('help-03', 'Release notes filtered by product and fix pack'))] },
      { title: 'Customer Portal', blocks: [images(shot('help-17', 'A customer’s project overview, with its environments and support notes'), shot('help-18', 'The project’s timeline of upcoming events and tickets'))] },
      // Liferay's product design system, adapted for a help center and customer
      // portal built on Liferay DXP beside Zendesk. A plain title and no caption:
      // the whole story doesn't fit in one line (Patrick, December 2, 2026). One
      // board, read top to bottom, left to right: foundations, then buttons and
      // links, form fields, and dropdowns and content. Patrick asked for colors,
      // even padding and fewer one-off cards, so the copy adds Colors and Spacing
      // and keeps four alert types. He found the swatches too big and dropped the
      // empty state, so the outer columns end level, a little above the middle
      // two (Patrick, December 2, 2026). The icons close the section as part of
      // the same system. Feedback moves to the end.
      {
        title: 'Design system',
        blocks: [
          images(shot('help-14', 'The Help Center’s design system: colors, type, spacing and elevations, buttons and links, form fields and dropdowns, notes and alerts, cards and an article list')),
          images(shot('help-09', 'Grid of support icons')),
        ],
      },
      {
        title: 'Feedback',
        blocks: [{
          quotes: [
            { text: 'I really like the new help center - great work. … It’s easy to navigate, and great to have all of the support resources in one place.', who: 'A Liferay customer' },
            { text: 'Great experience. Got the solution instantly.', who: 'A Liferay customer' },
          ],
        }],
      },
    ],
  },
  {
    id: 'partner-portal',
    title: 'Partner Portal Redesign',
    shortTitle: 'Partner Portal',
    company: 'Liferay',
    year: '2017',
    line: 'A cleaner portal for partners to find resources, register deals and request funds',
    tab: 'product',
    sections: [
      { blocks: [images(shot('partner-01', 'Resources page with filters and featured downloads'))] },
      // Partner Sales joins the partner home beside the tall welcome page (October 31, 2026).
      { title: 'Pages', blocks: [leftOf(shot('partner-02', 'Welcome page for a new partner'), shot('partner-03', 'Partner home with announcements'), shot('partner-04', 'Partner Sales page with tools and resources'))] },
    ],
  },
  // Back in, last of the product work: the app first, then the icons and the
  // graphics (Patrick, December 2, 2026: the app leads, with more of its screens,
  // and the list shows the first phone screen, not the logo). The six ordering
  // screens have their typos fixed. An animated landing screen can take the first
  // phone's place once he finds the video. The graphics credit carries over the
  // 2024 portfolio's note that they mix original and downloaded elements.
  {
    id: 'tumee',
    title: 'TuMee',
    company: 'TuMee',
    year: '2014–2017',
    line: 'The iPhone app and brand for a delivery startup, as its only designer',
    tab: 'product',
    thumbnail: { from: 'tumee-02-1.avif', fit: 'phone' },
    sections: [
      { blocks: [images(shot('tumee-02', 'Three iPhone screens: choosing cheap or fast delivery, checking out with a delivery fee picker and tracking an order'))] },
      { title: 'Ordering', blocks: [images(shot('tumee-09', 'Six iPhone screens in order: typing a delivery address, browsing nearby places, a bakery’s menu, a decaf roast with its size and special instructions, the cart, and the delivery request received'))] },
      { title: 'Icons', blocks: [images(art('tumee-01', 'TuMee’s icons: foods on wheels, a parachuting taco, a chicken with a propeller and line icons for the app'))] },
      {
        title: 'Graphics',
        blocks: [creditedGallery('Made with original and downloaded elements', 3,
          square(art('tumee-03', 'A man on a couch holding up a sandwich')),
          square(art('tumee-04', 'A woman in a robe on a throne, soaking her feet among shopping bags')),
          square(art('tumee-05', 'Circles of things to deliver around the TuMee logo')),
          square(art('tumee-06', 'A burger on wheels flying an American flag')),
          square(art('tumee-07', 'A hand choosing the middle of three coins')),
          square(art('tumee-08', 'A donut on wheels among sprinkles')),
        )],
      },
    ],
  },
  // First among the personal projects (Patrick, October 31, 2026): its clip is the sharper one.
  {
    id: 'abc-flashcards',
    title: 'ABC Flashcards',
    company: 'Personal',
    year: '2024',
    line: 'An interactive prototype I made to help my son learn his ABCs',
    tab: 'personal',
    sections: [
      { blocks: [images(art('abc-01', 'Letter flashcards, each with a character or person he knows'))] },
      // The prototype's own recording (Patrick's original file, November 6, 2026),
      // cropped to the screen so the phone mockup is gone, at 60 fps. One loop. Each
      // edge extends 36 px with its own pixels, so the reset button doesn't meet the
      // clip's edge.
      {
        title: 'Prototype',
        blocks: [{
          video: {
            file: 'abc-demo.mp4',
            poster: 'abc-demo.avif',
            width: 1632,
            height: 816,
            label: 'ABC Flashcards prototype',
            description: 'ABC Flashcards on a phone: letters ride a Ferris wheel, and tapping one opens its card, S for Sloth, B for Boss Baby, A for Alligator, before the wheel turns again.',
          },
        }],
      },
    ],
  },
  {
    id: 'quick-section',
    title: 'Quick Section',
    company: 'Personal',
    year: '2024',
    line: 'A Figma plugin I built with Cursor to add colored sections and headers in one step',
    tab: 'personal',
    // The panel without the set's empty canvas around it, so it reads at thumbnail size.
    thumbnail: { from: 'quick-01.avif' },
    sections: [
      { blocks: [images(shot('quick-01', 'The Quick Section plugin panel with section and header colors'))] },
      // The demo recording (Patrick's original file, November 6, 2026), cropped to the
      // canvas and the plugin so the menu bar, the file tabs and the account photo stay
      // out. It loops from the plugin already open, past the Plugins menu, to its own
      // fade.
      {
        title: 'Demo',
        blocks: [{
          video: {
            file: 'quick-demo.mp4',
            poster: 'quick-demo.avif',
            width: 1244,
            height: 766,
            label: 'Quick Section demo',
            description: 'Quick Section in Figma: with nine frames selected, one click wraps them in a gray section with a header across the top and another down the side, each in the color set in the plugin panel. Then the same runs again from keyboard shortcuts.',
          },
        }],
      },
    ],
  },
  {
    id: 'photography',
    title: 'Photography',
    company: 'Freelance and The Juice Daily',
    year: '2011–2016',
    line: 'Concerts for The Juice Daily, then weddings and portraits',
    tab: 'freelance',
    // October 9, 2026: more concerts under The Juice Daily and more weddings, each
    // set one card with an even grid inside. The new frames are split from the 2022
    // portfolio's collages (Figma SvZ4aCVZYTpFs0wENRgI81). October 10: the two
    // friends' studio portraits close The Juice Daily's grid as squares, since a
    // 3:2 cell would cut their hats or chins (Patrick: they fit there better than
    // under Portraits).
    sections: [
      { blocks: [images(art('juice-01', 'A rapper under purple stage light'))] },
      {
        title: 'The Juice Daily',
        blocks: [gallery(2,
          art('juice-03', 'A stage and its crowd from the back of the room'),
          art('juice-07', 'A rapper mid-verse, arms out, in sunglasses'),
          art('juice-09', 'A rapper close on the mic'),
          art('juice-08', 'A singer against a wall of lights'),
          square(art('juice-06a', 'A friend in a knit beanie, head bowed, in a studio portrait')),
          square(art('juice-06b', 'A friend in a Los Angeles cap, in a studio portrait')),
        )],
      },
      {
        title: 'Weddings',
        blocks: [gallery(3,
          art('freelance-03', 'A couple on their wedding day, in black and white'),
          art('freelance-05', 'A proposal in a winery'),
          art('wedding-chapel', 'A bride and groom walking past a chapel statue'),
          art('wedding-kiss', 'A couple kissing on a garden path'),
          art('wedding-rings', 'A ring slipped on, in black and white'),
          art('wedding-groom', 'A groom smiling as his bride arrives'),
        )],
      },
      // Three, in one even grid like the sets above (Patrick, October 12, 2026): two
      // side by side left the shorter one floating in its card. The black and white
      // portrait is cropped to 3:2 from its square, and the girl in the park comes
      // from the 2022 portfolio's swings collage.
      {
        title: 'Portraits',
        blocks: [gallery(3,
          art('freelance-11', 'A boy in a striped shirt'),
          art('freelance-15', 'A boy lying on a rug, smiling up, in black and white'),
          art('portrait-park', 'A girl in a blue dress, leaning in and laughing'),
        )],
      },
    ],
  },
  {
    id: 'hpla',
    title: 'HPLA',
    company: 'Deshawn Raw',
    year: '2011',
    line: 'Graphics and a lookbook for a YouTube creator’s clothing line',
    tab: 'freelance',
    sections: [
      { blocks: [images(art('hpla-06', 'A model in a Find yourself tee'))] },
      { title: 'Lookbook', blocks: [images(art('hpla-04', 'The glyph tee'), art('hpla-07', 'The hoodie'))] },
      // Three of his graphics: the Nevaeh tee and the California Love flag stacked
      // beside the tall yin yang print. Patrick dropped the logo on October 30,
      // 2026: a third piece in the stack made every piece too small, and the
      // opening photo stays on its own like every other page's. The Nevaeh export
      // lost its old "Graphics" heading. The crosses and the anarchy mark stay out.
      {
        title: 'Graphics',
        blocks: [
          stack(
            art('hpla-14', 'A yin yang print'),
            art('hpla-11', 'The Nevaeh tee: a woman blowing on a dandelion, seen through tall HPLA letters'),
            art('hpla-15', 'A California Love flag: the state bear over a field of world flags'),
          ),
        ],
      },
    ],
  },
];

/**
 * Left out until their exports are redone in Figma with made-up names and
 * generic faces (October 8, 2026). The Retirement Savings Portal shows the real
 * prospect's name and news photos of real people; Publications shows coworkers'
 * names and faces. The Help Center's ticket page, which names a real customer, is
 * left out of its project for the same reason. The Provisioning System came back
 * on December 2, 2026, after that scrub.
 */
export const hiddenArchiveIds = ['retirement-portal', 'publications'] as const;

export const findArchiveProject = (id: string) => archive.find(project => project.id === id);

/** Every project in All's order. Previous and next on a project page follow it too. */
export const archiveInOrder: ArchiveProject[] = ALL_ORDER.flatMap(tab => archive.filter(project => project.tab === tab));

/** The projects a tab lists. */
export const archiveFor = (filter: ArchiveFilter): ArchiveProject[] => (filter === 'all' ? archiveInOrder : archive.filter(project => project.tab === filter));

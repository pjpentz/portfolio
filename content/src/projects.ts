// Project pages, from the Figma Pages frames (Project / <name> / Desktop / Light).
// Demo ids name coded scenes; the site maps each id to its scene package.
import type { ProjectSlug } from './paths.ts';

export type DemoId = 'saywave-hero' | 'mbc-hero' | 'gummygrab-hero' | 'gummygrab-capture' | 'gummygrab-board' | 'gummygrab-split' | 'mbc-scheduling' | 'mbc-scoring' | 'mbc-progress' | 'mbc-system' | 'saywave-visualizers' | 'saywave-transform' | 'saywave-review' | 'saywave-onboarding' | 'spr-hero' | 'spr-branding' | 'spr-navigation' | 'spr-theming' | 'offsite-sim-hero' | 'offsite-reports' | 'offsite-build' | 'offsite-board' | 'offsite-team' | 'offsite-guide' | 'offsite-eggs' | 'maxdiff-survey' | 'maxdiff-export' | 'maxdiff-answers' | 'maxdiff-results' | 'chart-builder' | 'chart-builder-columns' | 'chart-builder-charts';

export type Media = {
  /** A coded demo, once its scene exists. */
  demo?: DemoId;
  /** A figure built for the page instead of a demo, such as MBC's results. */
  figure?: 'mbc-outcomes';
  /** A demo that doesn't move, such as a figure drawn as a scene: drawn once, with no playback or controls. */
  frozen?: boolean;
  /** What the 4:3 frame will hold until then. */
  placeholder: string;
};

export type Project = {
  slug: ProjectSlug;
  /** The project's name: the card's link name and the breadcrumb. */
  name: string;
  /** In previous/next navigation on phones, where the full name would wrap. */
  shortName?: string;
  /** What the home card's 4:3 media will hold once its demo exists. */
  cardMedia: string;
  /**
   * The project's own colour, from its product (products/<product>/src/colors.css):
   * the Music button's sun takes it on the project's page (Patrick, November 25, 2026).
   */
  musicColor: string;
  title: string;
  summary: string;
  meta: { label: string; value: string }[];
  /**
   * Outline buttons in the intro. A link without an href is left out until it
   * has one. The icon names where it goes; leave it out for an ordinary web
   * page, since every link takes the external-link icon on hover.
   */
  links: { label: string; icon?: 'chrome' | 'figma' | 'github' | 'play' | 'download'; href: string | null }[];
  hero: Media;
  highlights: (Media & { title: string })[];
  story: { title: string; body: string }[];
};

/**
 * Home page order (Patrick, November 25, 2026): SimplePractice MBC leads, the work
 * with the most real-world impact, then the redesign concept, then the personal
 * projects, Saywave and GummyGrab. The AI practice simulator joins fourth, just
 * before GummyGrab (November 30). Until then the redesign concept led, as the
 * strongest UI work (October 9).
 */
export const projects: Project[] = [
  {
    slug: 'mbc',
    // Named for the company, since this is SimplePractice's shipped product and
    // the redesign concept isn't. The summary spells out the acronym (Patrick,
    // October 9, 2026).
    name: 'SimplePractice MBC',
    shortName: 'MBC',
    cardMedia: 'SimplePractice MBC demo',
    musicColor: '#1371c8', // SimplePractice's ocean 500, its buttons and links
    title: 'SimplePractice MBC',
    summary: 'Measurement-based care to help clinicians track client progress',
    meta: [{ label: 'Role', value: 'UI/UX, System design, Research' }, { label: 'Year', value: '2023' }],
    // SimplePractice's own feature page, so a visitor can see it shipped (Patrick, October 13, 2026).
    links: [{ label: 'View feature page', href: 'https://www.simplepractice.com/features/measurement-based-care/' }],
    hero: { demo: 'mbc-hero', placeholder: 'SimplePractice MBC demo' },
    highlights: [
      { title: 'Scheduling questionnaires around appointments', demo: 'mbc-scheduling', placeholder: 'Scheduling demo' },
      { title: 'Automatic scoring and interpretation', demo: 'mbc-scoring', placeholder: 'Scoring demo' },
      { title: 'Progress tracking across measures', demo: 'mbc-progress', placeholder: 'Progress tracking demo' },
      { title: 'Modular system', demo: 'mbc-system', placeholder: 'Measure system demo' },
      { title: 'Results after launch', figure: 'mbc-outcomes', placeholder: 'Outcomes' },
    ],
    story: [
      { title: "Problem", body: "Measurement-based care helps clinicians track client progress through short, scored questionnaires called measures. SimplePractice could already send these questionnaires, but it couldn't score them or show progress over time. I led the design work to bring those steps into the product, working closely with my PM throughout." },
      { title: "Manual work", body: "Inside the company, we assumed the main problem was clients not completing questionnaires. In interviews, clinicians told us that completion was a problem, but they had ways to handle it. The bigger burden was repeatedly sending questionnaires, scoring them on paper and looking up what each score meant." },
      { title: "Build or buy", body: "The original focus on client completion had led leadership to consider buying a therapy homework app. I audited it alongside our own product and found we already had much of what we needed, including questionnaires and reminders. The interviews suggested that client-engagement features wouldn’t address the main problem, so we recommended building measurement-based care into SimplePractice." },
      { title: "Clinical guidance", body: "Once we decided to build it ourselves, we still needed to work out how to interpret the scores. I compared common measures and found that their interpretation guidance was often vague or scattered. The vendors selling measure libraries offered little improvement, so we recommended building our own library, with our in-house clinician checking the scoring and interpretations. A content designer helped make that information clear and consistent in the product, setting standards for the questionnaires and score guidance. They also worked with me on copy throughout the experience and gave feedback on the designs." },
      { title: "Scheduling", body: "We initially planned for clinicians to schedule questionnaires from the results page because it was quicker to build. Testing showed that clinicians looked for it where they already sent forms, so we moved scheduling there. We also learned that some clinicians wanted questionnaires scheduled around appointments, while others needed weekly intervals. We prioritized appointment-based scheduling, and the feature ultimately supported both." },
      { title: "First release", body: "For the first release, we focused on the two measures clinicians used most, PHQ-9 for depression and GAD-7 for anxiety. We'd hoped to score past questionnaires so clinicians could see trends immediately, but those questionnaires weren't built with scoring in mind. After repeated bugs in testing, we dropped scoring for past questionnaires before launching." },
      { title: "Measure library", body: "The clearest feedback after launch was that clinicians needed more measures. To make new measures easier to build, I designed reusable scoring and chart templates and set up a process with the team for researching, reviewing and adding each one. The library grew to 20 measures." },
      { title: "Looking back", body: "Clinicians already had routines for sending forms and preparing for appointments. The project reinforced how much a new feature depends on fitting those routines, even when that takes more work to build." },
    ],
  },
  // Naming (Patrick, October 9, 2026): "Redesign concept" everywhere, the card,
  // the heading and the breadcrumb, so nobody takes it for SimplePractice's own
  // redesign. The summary names the product. Role is what he made, the screens
  // and the system patterns, rather than a job title for a project of his own.
  {
    slug: 'simplepractice-redesign',
    name: 'Redesign concept',
    shortName: 'Redesign',
    cardMedia: 'Redesign concept demo',
    musicColor: '#e9af00', // the concept's buttons' yellow (#ffc700), a little deeper, so it holds on its own (Patrick, November 25, 2026)
    title: 'Redesign concept',
    summary: "Bringing SimplePractice's new brand into the product",
    meta: [{ label: 'Role', value: 'UI, Design system' }, { label: 'Year', value: '2024' }],
    links: [{ label: 'Play prototype', icon: 'play', href: null }],
    hero: { demo: 'spr-hero', placeholder: 'Redesign concept demo' },
    // Branding is the headline, Navigation fixes the noise the story opens
    // with, and Theming leads into the story's takeaway.
    highlights: [
      { title: 'New branding in the product', demo: 'spr-branding', placeholder: 'Branding demo' },
      { title: 'Two-tier navigation', demo: 'spr-navigation', placeholder: 'Navigation demo' },
      { title: 'UI theming', demo: 'spr-theming', placeholder: 'Theming demo' },
    ],
    story: [
      { title: "Problem", body: "Across SimplePractice, dense screens were crowded with alert badges and prominent buttons, while inconsistent styling added to the visual noise. I kept noticing this while working on notifications." },
      { title: "New brand", body: "At the same time, marketing had introduced a new brand that hadn’t reached the product yet. Alongside the notifications work, I explored a quieter interface using the new brand, focusing on a few core screens and the patterns they shared. I wanted to see whether this broader exploration could inform the notifications work." },
      { title: "Navigation", body: "I designed two-tier navigation, with the main sections in an icon rail and the pages within each section in a sidebar. That let me move some navigation out of the page itself, leaving more room for the content and fewer controls competing for attention. Alongside the navigation changes, I made alert badges quieter and explored an inbox that brought notifications and other communication channels together." },
      { title: "Theming", body: "An earlier navigation update had drawn customer pushback, so I was conscious of how much change the redesign would introduce. I explored themes ranging from plain white navigation to the full brand color as one way to give clinicians some control over how the redesigned product would look." },
      { title: "Where it landed", body: "When I learned another team was working on navigation, I shared the concept with them and the design system team as a reference. The redesign stayed a personal exploration of how the new brand could fit a product clinicians already knew. Some of its ideas also informed how individual notifications were laid out in my regular project work." },
    ],
  },
  {
    slug: 'saywave',
    name: 'Saywave',
    cardMedia: 'Saywave demo',
    musicColor: '#dc2626', // Saywave's red (its error and recording state)
    title: 'Saywave',
    summary: "A personal dictation app and a playground for voice-responsive visuals",
    meta: [{ label: 'Role', value: 'Design, Build' }, { label: 'Year', value: '2026' }],
    // Repo public December 1, 2026. Download stays hidden until Patrick publishes a
    // release: then its href is https://github.com/pjpentz/saywave/releases/latest.
    links: [
      { label: 'Download for Mac', icon: 'download', href: null },
      { label: 'View on GitHub', icon: 'github', href: 'https://github.com/pjpentz/saywave' },
    ],
    hero: { demo: 'saywave-hero', placeholder: 'Saywave demo' },
    highlights: [
      { title: 'Recording visualizations', demo: 'saywave-visualizers', placeholder: 'Recording visualizations demo' },
      { title: 'Automatic text cleanup', demo: 'saywave-transform', placeholder: 'Text transformation demo' },
      { title: 'Text pad for reviewing and editing', demo: 'saywave-review', placeholder: 'Text pad demo' },
      { title: 'From setup to first dictation', demo: 'saywave-onboarding', placeholder: 'Onboarding demo' },
    ],
    story: [
      { title: "Starting point", body: "I liked the dictation apps I was using, but I wanted to see if I could build my own with a few changes to better fit how I work. One thing I wanted was a place to review messages before inserting them into another app, without worrying about accidentally sending them. I also enjoy building personal projects, so it felt like a good chance to learn what I could do with the latest AI coding tools." },
      { title: "First version", body: "I built the first version for myself over about a month of evenings in spring 2025, hoping to run it for free. I used OpenAI’s Whisper model to transcribe my speech locally, but the output often had awkward spacing and punctuation. I tried fixing those issues in code, but kept running into new cases. I eventually kept transcription local and used an inexpensive OpenAI cloud model to clean up the text afterward. It handled those fixes better than the local models I tried." },
      { title: "Rebuild", body: "The first version did what I needed, so I stopped developing it and kept using it for my own work. Later, I decided to rebuild Saywave and refine the design so I could include it in my portfolio. I rebuilt it with coding agents in August 2026, working in phases with a code review after each one." },
      { title: "Visualizations", body: "During the rebuild, I explored how the recording window could respond to my voice. I tried many visualizations and kept four, tuning how each moved with changes in volume and pauses between words. When recording stops, each becomes a matching loading animation while the text is processed." },
      { title: "Cleanup", body: "In the current version, I can set cleanup instructions for each app, so a message gets different formatting than a note without my having to specify it each time. Saywave applies those instructions automatically after transcription, removing filler and false starts while keeping my words." },
      { title: "Text pad", body: "The window I’d built for reviewing messages became a text pad for longer pieces of writing. I can keep adding to a draft over several recordings and edit as I go." },
      { title: "Today", body: "I still use Saywave for my own writing and coding. Over time, I’d like it to become a writing assistant that learns my preferences and helps me develop and refine drafts in the text pad." },
    ],
  },
  {
    slug: 'practice-simulator',
    // The simulated practices are the project; the trip guide from the same
    // offsite is in the Archive (Patrick, November 30, 2026). Never name the
    // product the team was exploring; see docs/private/projects/analytics-offsite.md.
    name: 'AI practice simulator',
    shortName: 'Practice simulator',
    cardMedia: 'AI practice simulator demo',
    musicColor: '#1d6fd6', // the simulator viewer's blue, its links and charts
    title: 'AI practice simulator',
    summary: 'Simulated therapy practices for testing AI on realistic records',
    meta: [{ label: 'Role', value: 'Design, Build, Facilitation' }, { label: 'Year', value: '2026' }],
    links: [],
    hero: { demo: 'offsite-sim-hero', placeholder: 'AI practice simulator demo' },
    highlights: [
      { title: 'Prototype with simulated practice data', demo: 'offsite-reports', placeholder: 'Prototype demo' },
      { title: 'How I built the simulation', demo: 'offsite-build', frozen: true, placeholder: 'Build figure' },
      { title: 'Workshop I designed and ran', demo: 'offsite-board', placeholder: 'Workshop board demo' },
      { title: 'Some of what the team built', demo: 'offsite-team', frozen: true, placeholder: 'Team pages' },
    ],
    story: [
      { title: "Problem", body: "Our analytics team at SimplePractice was exploring how AI could help therapy practice owners understand their own business. We wanted to try the idea before designing anything, but we couldn't use customer data. So for our offsite in Denver, I built simulated practices and designed a hands-on workshop around them." },
      { title: "Simulated practices", body: "I simulated three group practices, each with about four years of records that agree across scheduling, billing, the books, the bank and payroll. Each hides a problem, such as being busier than ever but short of cash. A practice is a folder of those records, with a short prompt, a map of the reports and a simple viewer. I didn't build an AI on top because the quickest way to start was to let Claude, Cursor or Codex open the folder. That also showed what these tools could do out of the box." },
      { title: "Building them", body: "I built the practices in Claude Code within a couple of days, starting with context: our demo account's reports, Help Center articles and every metric's definition. Then Claude Fable 5.2 planned the practices and coordinated Claude Opus 5.5, which built them. I gave the builder an approach rather than a fixed plan so it could change course and go back to the planner when it got stuck. Codex reviewed the work at milestones, and another model played a participant before the workshop." },
      { title: "The workshop", body: "Most of us pictured AI as a chat, so we tested that in the workshop. Four pairs of teammates, some in the room and some on Zoom, each played a practice owner with a problem they couldn't explain. They spent half an hour working through it, then another half hour having the AI build something to fix whatever bothered them, usually a page. The pair with the cash problem built a forecast of what fixing its causes would be worth." },
      { title: "What we learned", body: "Answers need to be visual and told as a short story, however clear the text is. The AI was good at finding the data, but often too sure of itself on open-ended questions, especially with cheaper models. People also wanted to see where each number came from. Chat helped early on, but once an owner is keeping an eye on their numbers, the AI could bring things to them first. Watching the pairs build their own tools, I came away thinking we may not need to build everything ourselves if customers have a solid foundation and AI to fill the gaps." },
      { title: "Where it landed", body: "The simulator is now a repo anyone on the team can run, with a guide for making new practices." },
    ],
  },
  {
    slug: 'gummygrab',
    name: 'GummyGrab',
    cardMedia: 'GummyGrab demo',
    musicColor: '#476deb', // GummyGrab's blue, its primary button
    title: 'GummyGrab',
    summary: "A screenshot workflow from Chrome to organized Figma boards",
    meta: [{ label: 'Role', value: 'UI/UX, Build, Brand' }, { label: 'Year', value: '2023' }],
    links: [
      { label: 'Get extension', icon: 'chrome', href: 'https://chromewebstore.google.com/detail/gummygrab/olpfckigcpdaamojgmndbfcnbmkjlohg' },
      { label: 'Get plugin', icon: 'figma', href: 'https://www.figma.com/community/plugin/1268974573188158702/gummygrab-beta' },
    ],
    hero: { demo: 'gummygrab-hero', placeholder: 'GummyGrab demo' },
    highlights: [
      { title: "Browser capture", demo: 'gummygrab-capture', placeholder: 'Capture demo' },
      { title: "Local files to Figma boards", demo: 'gummygrab-board', placeholder: 'Board creation demo' },
      { title: "Long screenshots at full quality", demo: 'gummygrab-split', placeholder: 'Long-shot quality demo' },
    ],
    story: [
      { title: "Problem", body: "I'm always collecting screenshots for design inspiration and research. Taking them is easy, but organizing and labeling them in Figma is tedious." },
      { title: "App or plugin", body: "My first idea was a web app for collecting and organizing screenshots. But I still wanted to keep my references in Figma, so the app would need to connect to it too. I decided to start smaller, with a Chrome extension to capture screenshots and a Figma plugin to organize them." },
      { title: "Learning to code", body: "After getting a basic screenshot tool working with ChatGPT, I decided to build GummyGrab myself. This was my first real coding project, and I knew little beyond HTML and CSS. I worked in small steps, copying code into my files, testing it and bringing errors back to the chat." },
      { title: "File names", body: "The plugin needed to know how to organize the screenshots coming from Chrome. I didn't know much about servers, so I used downloaded files to move the screenshots and their details into Figma. I first tried packing everything into one data file, but importing it was slow. Instead, I kept the screenshots as image files and put their category and order in the file names, with notes and links downloaded separately. After the files are dropped into Figma, the plugin uses that information to organize the board." },
      { title: "Long screenshots", body: "Figma shrinks images that exceed its size limit, which can make long screenshots blurry or pixelated. I added an option in the extension to split them into smaller images, which the plugin puts back together on the canvas at full quality." },
      { title: "Weekly users", body: "I shipped the extension and plugin after about nine months of evenings. Around 400 people use GummyGrab each week, and I still use it for my own design work." },
    ],
  },
];

export function findProject(slug: string): Project | undefined {
  return projects.find(p => p.slug === slug);
}

/** One side of the project navigation. `up` marks the way back to all work. */
export type Neighbor = { href: string; label: string; title: string; shortTitle?: string; up?: boolean };

/** The way home from either end of the project list. */
export const allWork: Neighbor = { href: '/', label: 'Back to', title: 'All work', up: true };

/**
 * Previous and next in home page order. The navigation never loops: the first
 * project's empty side, and the last's, lead back to all work with an up arrow,
 * so a visitor at the end always has a way on that can't be mistaken for another
 * project (Patrick, October 9, 2026).
 */
export function neighbors(slug: ProjectSlug): { previous: Neighbor; next: Neighbor } {
  const index = projects.findIndex(p => p.slug === slug);
  const before = projects[index - 1];
  const after = projects[index + 1];
  const to = (project: Project, label: string): Neighbor => ({ href: `/work/${project.slug}`, label, title: project.name, shortTitle: project.shortName });
  return {
    previous: before ? to(before, 'Previous project') : allWork,
    next: after ? to(after, 'Next project') : allWork,
  };
}

// Each archive image's web file and size, so the page reserves its space before
// it loads. Generated from the exports in content/media/archive: AVIF, with WebP
// for a set's whole image, which has see-through gaps between its screens.
//
// A screen is cropped to its edges with square corners, so the page draws one
// radius, shadow and outline for every screen (October 30, 2026). A set of
// screens, such as ten iPhones, is split into one file per screen, each placed
// where it sat in the set; the whole set stays as `file`, the source of the
// Archive list's thumbnail (tools/archive-thumbs.ts).

/**
 * Phones, and panels such as emails, a plugin or a color picker, keep the 8 px
 * radius; desktop pages take one step less (Patrick, October 31, 2026).
 */
export type ArchiveDevice = 'phone' | 'panel';

/** One screen of a set, at its place in the set's frame, in image pixels. */
export type ArchivePiece = { file: string; x: number; y: number; width: number; height: number; device?: ArchiveDevice };

export type ArchiveMedia = {
  file: string;
  width: number;
  height: number;
 
  device?: ArchiveDevice;
  set?: { width: number; height: number; pieces: ArchivePiece[] };
};

export const archiveMedia: Record<string, ArchiveMedia> = {
  'abc-01': { file: 'abc-01.avif', width: 1792, height: 934 },
  'abc-02': { file: 'abc-02.webp', width: 1200, height: 596 },
  'commerce-01': { file: 'commerce-01.avif', width: 1788, height: 1236 },
  'commerce-03': { file: 'commerce-03.avif', width: 1052, height: 1850 },
  'commerce-04': { file: 'commerce-04.avif', width: 1052, height: 1056 },
  'commerce-05': { file: 'commerce-05.avif', width: 1052, height: 1272 },
  'commerce-06': { file: 'commerce-06.avif', width: 1580, height: 1362 },
  'emails-02': { file: 'emails-02.avif', width: 1020, height: 1914, device: 'panel' },
  'emails-03': { file: 'emails-03.avif', width: 1020, height: 1694, device: 'panel' },
  'emails-05': { file: 'emails-05.avif', width: 1020, height: 1562, device: 'panel' },
  'emails-06': {
    file: 'emails-06.webp', width: 1792, height: 1239,
    set: { width: 1792, height: 1239, pieces: [
      { file: 'emails-06-1.avif', x: 0, y: 0, width: 326, height: 604, device: 'phone' },
      { file: 'emails-06-2.avif', x: 367, y: 0, width: 324, height: 1238, device: 'phone' },
      { file: 'emails-06-3.avif', x: 733, y: 0, width: 326, height: 796, device: 'phone' },
      { file: 'emails-06-4.avif', x: 1100, y: 0, width: 324, height: 926, device: 'phone' },
      { file: 'emails-06-5.avif', x: 1466, y: 0, width: 326, height: 752, device: 'phone' },
    ] },
  },
  'freelance-03': { file: 'freelance-03.avif', width: 1001, height: 668 },
  'freelance-05': { file: 'freelance-05.avif', width: 1001, height: 666 },
  'freelance-11': { file: 'freelance-11.avif', width: 1000, height: 668 },
  'freelance-15': { file: 'freelance-15.avif', width: 900, height: 600 },
  // Exported at 2x from the edited Figma copy with its backdrop off (November 6, 2026):
  // the pages as in Patrick's original, the front page's shading on the back page, and
  // the mockups' photo avatar. Figma flattens the export onto #F5F5F5, so the alpha is
  // drawn from the two pages' rounded outlines and their edges taken off that gray.
  'help-01': { file: 'help-01.webp', width: 2304, height: 1296 },
  'help-02': { file: 'help-02.avif', width: 1062, height: 866 },
  'help-03': { file: 'help-03.avif', width: 1062, height: 1064 },
  'help-05': { file: 'help-05.avif', width: 1592, height: 1730 },
  'help-09': { file: 'help-09.avif', width: 1792, height: 1118 },
  'help-13-1': { file: 'help-13-1.avif', width: 518, height: 842 },
  'help-13-2': { file: 'help-13-2.avif', width: 564, height: 934 },
  'help-13-3': { file: 'help-13-3.avif', width: 564, height: 828 },
  // More of the Help Center (December 2, 2026): a docs article and two Customer
  // Portal project pages, exported at 3x from copies on the Figma page "Archive
  // exports (Claude, Oct 2026)" without their shadows or rounded corners, trimmed
  // of the 1 px blended edge and scaled to 2x. The copies swap the real customer
  // for Alder Air Cargo, the made-up customer in Provisioning, with its partner,
  // region and notes, and give the nav, the outline, the environments and the
  // tickets real names in place of filler. Dates follow one story: the project
  // started March 2, 2018, and it's June 20, 2018. The project is on DXP 7.0,
  // so no ticket names a 7.1 fix pack. The support instructions and tickets come
  // from the customer's side (Jordan Hale, its IT lead from Provisioning), and the
  // article's two .war chips match.
  'help-16': { file: 'help-16.avif', width: 1064, height: 1302 },
  'help-17': { file: 'help-17.avif', width: 1064, height: 926 },
  'help-18': { file: 'help-18.avif', width: 1064, height: 782 },
  'hpla-04': { file: 'hpla-04.avif', width: 1000, height: 612 },
  'hpla-06': { file: 'hpla-06.avif', width: 1000, height: 668 },
  'hpla-07': { file: 'hpla-07.avif', width: 1000, height: 626 },
  'hpla-11': { file: 'hpla-11.webp', width: 896, height: 660 },
  'hpla-14': { file: 'hpla-14.avif', width: 1000, height: 1082 },
  'juice-01': { file: 'juice-01.avif', width: 1000, height: 564 },
  'juice-03': { file: 'juice-03.avif', width: 1000, height: 564 },
  'juice-06a': { file: 'juice-06a.avif', width: 500, height: 500 },
  'juice-06b': { file: 'juice-06b.avif', width: 500, height: 500 },
  'partner-01': { file: 'partner-01.avif', width: 1768, height: 1072 },
  'partner-02': { file: 'partner-02.avif', width: 1062, height: 1222 },
  'partner-03': { file: 'partner-03.avif', width: 1062, height: 732 },
  'partner-04': { file: 'partner-04.avif', width: 1064, height: 916 },
  'portal-01': {
    file: 'portal-01.webp', width: 1792, height: 975,
    set: { width: 1792, height: 975, pieces: [
      { file: 'portal-01-1.avif', x: 0, y: 0, width: 1338, height: 974 },
      { file: 'portal-01-2.avif', x: 1423, y: 182, width: 368, height: 792, device: 'phone' },
    ] },
  },
  'portal-04': { file: 'portal-04.avif', width: 1062, height: 1202 },
  'portal-05': { file: 'portal-05.avif', width: 1062, height: 872 },
  // More of the rebranded portal (December 2, 2026), exported the same way as the
  // Client Portal's new pages. The copies carry the footer fixes the other screens
  // have (714.555.0142, 250 Olive Branch Ln in Brea), fix "theraphy" and "Reaons",
  // and give billing one balance, $300, as on the phone in Mobile: the older
  // invoices are paid, and the account history covers the last 30 days and adds up.
  // The form is the Questionnaire that Documents lists as new, since Contact Info
  // is already done there. Billing is 3x wide, since it sits at 7/12 of the row
  // beside two screens.
  'portal-14': { file: 'portal-14.avif', width: 1064, height: 1362 },
  'portal-15': { file: 'portal-15.avif', width: 1592, height: 2722 },
  'portal-16': { file: 'portal-16.avif', width: 1064, height: 924 },
  // The Billing phone counts two insurance statements, as the desktop Billing
  // lists, with the 2 copied from "Statements (2)" above it (December 2, 2026).
  'portal-07': {
    file: 'portal-07.webp', width: 1792, height: 1641,
    set: { width: 1792, height: 1641, pieces: [
      { file: 'portal-07-1.avif', x: 0, y: 0, width: 314, height: 1640, device: 'phone' },
      { file: 'portal-07-2.avif', x: 370, y: 1, width: 314, height: 1126, device: 'phone' },
      { file: 'portal-07-3.avif', x: 739, y: 0, width: 314, height: 1372, device: 'phone' },
      { file: 'portal-07-4.avif', x: 1108, y: 0, width: 314, height: 1580, device: 'phone' },
      { file: 'portal-07-5.avif', x: 1478, y: 0, width: 314, height: 1374, device: 'phone' },
    ] },
  },
  'portal-10': {
    file: 'portal-10.webp', width: 1792, height: 832,
    set: { width: 1792, height: 832, pieces: [
      // The taller screen on the left (Patrick, October 31, 2026).
      { file: 'portal-10-2.avif', x: 0, y: 0, width: 868, height: 832 },
      { file: 'portal-10-1.avif', x: 924, y: 0, width: 868, height: 718 },
    ] },
  },
  'portrait-park': { file: 'portrait-park.avif', width: 501, height: 332 },
  'quick-01': {
    file: 'quick-01.webp', width: 1792, height: 1096,
    set: { width: 1792, height: 1096, pieces: [
      { file: 'quick-01.avif', x: 472, y: 160, width: 848, height: 776, device: 'panel' },
    ] },
  },
  'search-01': { file: 'search-01.avif', width: 1792, height: 1320 },
  'search-02': { file: 'search-02.avif', width: 1792, height: 2552 },
  'spapp-01': {
    file: 'spapp-01.webp', width: 1792, height: 637,
    set: { width: 1784, height: 629, pieces: [
      { file: 'spapp-01-1.avif', x: 0, y: 0, width: 838, height: 628 },
      { file: 'spapp-01-2.avif', x: 945, y: 0, width: 838, height: 628 },
    ] },
  },
  'spapp-03': {
    file: 'spapp-03.webp', width: 1792, height: 632,
    set: { width: 1792, height: 632, pieces: [
      { file: 'spapp-03-1.avif', x: 0, y: 0, width: 842, height: 632 },
      { file: 'spapp-03-2.avif', x: 950, y: 0, width: 842, height: 632 },
    ] },
  },
  'spapp-05': {
    file: 'spapp-05.webp', width: 1792, height: 1370,
    set: { width: 1792, height: 1370, pieces: [
      { file: 'spapp-05-1.avif', x: 0, y: 0, width: 842, height: 630 },
      { file: 'spapp-05-2.avif', x: 950, y: 0, width: 842, height: 630 },
      { file: 'spapp-05-3.avif', x: 0, y: 739, width: 842, height: 630 },
      { file: 'spapp-05-4.avif', x: 950, y: 739, width: 842, height: 630 },
    ] },
  },
  'spapp-06': {
    file: 'spapp-06.webp', width: 1792, height: 1422,
    set: { width: 1792, height: 1422, pieces: [
      { file: 'spapp-06-1.avif', x: 0, y: 0, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-2.avif', x: 369, y: 0, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-3.avif', x: 738, y: 0, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-4.avif', x: 1107, y: 0, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-5.avif', x: 1476, y: 0, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-6.avif', x: 0, y: 738, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-7.avif', x: 369, y: 738, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-8.avif', x: 738, y: 738, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-9.avif', x: 1107, y: 738, width: 316, height: 684, device: 'phone' },
      { file: 'spapp-06-10.avif', x: 1476, y: 738, width: 316, height: 684, device: 'phone' },
    ] },
  },
  'spw-01': { file: 'spw-01.avif', width: 1782, height: 1112 },
  'spw-03': { file: 'spw-03.avif', width: 1784, height: 1114 },
  'spw-05': { file: 'spw-05.avif', width: 1784, height: 1114 },
  'spw-10': {
    file: 'spw-10.webp', width: 1792, height: 1018,
    set: { width: 1784, height: 1009, pieces: [
      { file: 'spw-10-1.avif', x: 0, y: 2, width: 594, height: 868, device: 'panel' },
      { file: 'spw-10-2.avif', x: 681, y: 0, width: 518, height: 292 },
      { file: 'spw-10-3.avif', x: 1265, y: 0, width: 518, height: 292 },
      { file: 'spw-10-4.avif', x: 681, y: 358, width: 518, height: 294 },
      { file: 'spw-10-5.avif', x: 1265, y: 358, width: 518, height: 294 },
      { file: 'spw-10-6.avif', x: 681, y: 716, width: 518, height: 292 },
      { file: 'spw-10-7.avif', x: 1265, y: 716, width: 518, height: 292 },
    ] },
  },
  'spw-14': { file: 'spw-14.webp', width: 1792, height: 1410 },
  'spw-15': {
    file: 'spw-15.webp', width: 1792, height: 1224,
    set: { width: 1782, height: 1216, pieces: [
      { file: 'spw-15-1.avif', x: 0, y: 0, width: 828, height: 1216, device: 'panel' },
      { file: 'spw-15-2.avif', x: 951, y: 0, width: 830, height: 1214, device: 'panel' },
    ] },
  },
  'juice-07': { file: 'juice-07.avif', width: 496, height: 330 },
  'juice-08': { file: 'juice-08.avif', width: 415, height: 277 },
  'juice-09': { file: 'juice-09.avif', width: 415, height: 277 },
  'wedding-chapel': { file: 'wedding-chapel.avif', width: 493, height: 329 },
  'wedding-groom': { file: 'wedding-groom.avif', width: 496, height: 330 },
  'wedding-kiss': { file: 'wedding-kiss.avif', width: 418, height: 279 },
  'wedding-rings': { file: 'wedding-rings.avif', width: 495, height: 330 },
  'hpla-15': { file: 'hpla-15.avif', width: 1000, height: 659 },
  // Year in Review (December 1, 2026): the opening over the calendar, then square
  // slides cropped to their edges without Figma's shadow. Rendered from Figma at
  // 2x, and at 1.5x for the slides with large photos (yir-02, -04, -10 to -12),
  // where 2x failed, and for the shipped pair (yir-13, -14).
  'yir-01': { file: 'yir-01.avif', width: 1792, height: 1110 },
  'yir-02': { file: 'yir-02.avif', width: 960, height: 960, device: 'panel' },
  'yir-03': { file: 'yir-03.avif', width: 960, height: 960, device: 'panel' },
  'yir-04': { file: 'yir-04.avif', width: 960, height: 960, device: 'panel' },
  'yir-05': { file: 'yir-05.avif', width: 960, height: 960, device: 'panel' },
  'yir-06': { file: 'yir-06.avif', width: 960, height: 960, device: 'panel' },
  'yir-07': { file: 'yir-07.avif', width: 960, height: 960, device: 'panel' },
  'yir-08': { file: 'yir-08.avif', width: 960, height: 960, device: 'panel' },
  'yir-09': { file: 'yir-09.avif', width: 960, height: 960, device: 'panel' },
  'yir-10': { file: 'yir-10.avif', width: 960, height: 960, device: 'panel' },
  'yir-11': { file: 'yir-11.avif', width: 960, height: 960, device: 'panel' },
  'yir-12': { file: 'yir-12.avif', width: 960, height: 960, device: 'panel' },
  'yir-13': { file: 'yir-13.avif', width: 960, height: 960, device: 'panel' },
  'yir-14': { file: 'yir-14.avif', width: 960, height: 960, device: 'panel' },
  // Notifications (December 1, 2026): the final and grouping panels on their own at
  // 2x, trimmed of the light border they draw against the sidebar and cut off
  // below "Good faith estimate expiring" (Patrick: the full height read too tall),
  // then the recreated Reminders page.
  'notif-01': { file: 'notif-01.avif', width: 894, height: 1546, device: 'panel' },
  'notif-02': { file: 'notif-02.avif', width: 894, height: 1546, device: 'panel' },
  'notif-03': { file: 'notif-03.avif', width: 1792, height: 1206 },
  // The mini design systems (December 2, 2026). Patrick wants each board whole, as
  // he laid it out in the 2024 portfolio, not single cards blown up: each board is
  // a set of its cards, cut from 2x exports (3x for the Help Center's quarter-size
  // board) of copies on the Figma page "Archive exports (Claude, Oct 2026)". The
  // copies fix typos and Lorem ipsum, use a 555 number and example.com, label the
  // email image slot "Image", give the Help Center's filler strings real ones and
  // fade its red spacing redlines, which read as stray marks at this size. The
  // portal's board is split in two: foundations and first components, then the
  // rest of the components. Patrick cut its breakpoints and page body cards on
  // December 3 as too much for the project. He wants every column top-aligned
  // with one even gap, read top to bottom and left to right, so the second portal
  // part is laid out here rather than as the board had it. Each board's gap is
  // measured from the encoded heights, which the Archive media test checks. The
  // Help Center was rearranged that way in Figma, on its own copy on that page,
  // and its pieces keep their board positions: foundations first (colors, type,
  // spacing, elevations), then buttons and links, form fields, and dropdowns and
  // content. Colors and Spacing are new cards, drawn
  // from the colors and padding the board already uses (Patrick, December 2, 2026).
  'emails-07': {
    file: 'emails-07.webp', width: 1792, height: 1926,
    set: { width: 2209, height: 2373, pieces: [
      { file: 'emails-07-1.avif', x: 0, y: 0, width: 503, height: 840 },
      { file: 'emails-07-2.avif', x: 0, y: 905, width: 503, height: 1468 },
      { file: 'emails-07-3.avif', x: 568, y: 0, width: 504, height: 626 },
      { file: 'emails-07-4.avif', x: 569, y: 691, width: 504, height: 1478 },
      { file: 'emails-07-5.avif', x: 1136, y: 0, width: 504, height: 1126 },
      { file: 'emails-07-6.avif', x: 1137, y: 1191, width: 504, height: 720 },
      { file: 'emails-07-7.avif', x: 1704, y: 0, width: 504, height: 1106 },
      { file: 'emails-07-8.avif', x: 1705, y: 1171, width: 504, height: 844 },
    ] },
  },
  'portal-11': {
    file: 'portal-11.webp', width: 1792, height: 2404,
    set: { width: 2176, height: 2918, pieces: [
      { file: 'portal-11-1.avif', x: 0, y: 0, width: 1064, height: 980 },
      { file: 'portal-11-2.avif', x: 0, y: 1028, width: 1064, height: 382 },
      { file: 'portal-11-3.avif', x: 0, y: 1458, width: 1064, height: 252 },
      { file: 'portal-11-4.avif', x: 0, y: 1758, width: 1064, height: 788 },
      { file: 'portal-11-5.avif', x: 0, y: 2594, width: 1064, height: 324 },
      { file: 'portal-11-6.avif', x: 1112, y: 0, width: 1064, height: 1992 },
      { file: 'portal-11-7.avif', x: 1112, y: 2040, width: 1064, height: 624 },
    ] },
  },
  'portal-12': {
    file: 'portal-12.webp', width: 1792, height: 2120,
    set: { width: 2176, height: 2574, pieces: [
      { file: 'portal-12-1.avif', x: 0, y: 0, width: 1064, height: 1050 },
      { file: 'portal-12-2.avif', x: 0, y: 1098, width: 1064, height: 666 },
      { file: 'portal-12-3.avif', x: 0, y: 1812, width: 1064, height: 762 },
      { file: 'portal-12-4.avif', x: 1112, y: 0, width: 1064, height: 726 },
      { file: 'portal-12-5.avif', x: 1112, y: 774, width: 1064, height: 462 },
      { file: 'portal-12-6.avif', x: 1112, y: 1284, width: 1064, height: 534 },
      { file: 'portal-12-7.avif', x: 1112, y: 1866, width: 1064, height: 542 },
    ] },
  },
  'help-14': {
    file: 'help-14.webp', width: 1792, height: 2158,
    set: { width: 2008, height: 2416, pieces: [
      { file: 'help-14-1.avif', x: 0, y: 0, width: 699, height: 496 },
      { file: 'help-14-2.avif', x: 0, y: 544, width: 699, height: 1166 },
      { file: 'help-14-3.avif', x: 0, y: 1758, width: 699, height: 172 },
      { file: 'help-14-4.avif', x: 0, y: 1978, width: 699, height: 232 },
      { file: 'help-14-5.avif', x: 748, y: 0, width: 387, height: 178 },
      { file: 'help-14-6.avif', x: 748, y: 226, width: 387, height: 178 },
      { file: 'help-14-7.avif', x: 748, y: 452, width: 387, height: 178 },
      { file: 'help-14-8.avif', x: 748, y: 678, width: 387, height: 196 },
      { file: 'help-14-9.avif', x: 748, y: 922, width: 387, height: 256 },
      { file: 'help-14-10.avif', x: 748, y: 1226, width: 387, height: 174 },
      { file: 'help-14-11.avif', x: 748, y: 1448, width: 387, height: 170 },
      { file: 'help-14-12.avif', x: 748, y: 1666, width: 387, height: 172 },
      { file: 'help-14-13.avif', x: 748, y: 1886, width: 387, height: 114 },
      { file: 'help-14-14.avif', x: 748, y: 2048, width: 387, height: 356 },
      { file: 'help-14-15.avif', x: 1184, y: 0, width: 387, height: 512 },
      { file: 'help-14-16.avif', x: 1184, y: 560, width: 387, height: 418 },
      { file: 'help-14-17.avif', x: 1184, y: 1026, width: 387, height: 500 },
      { file: 'help-14-18.avif', x: 1184, y: 1574, width: 387, height: 652 },
      { file: 'help-14-19.avif', x: 1184, y: 2274, width: 387, height: 142 },
      { file: 'help-14-20.avif', x: 1620, y: 0, width: 388, height: 178 },
      { file: 'help-14-21.avif', x: 1620, y: 226, width: 388, height: 178 },
      { file: 'help-14-22.avif', x: 1620, y: 452, width: 388, height: 178 },
      { file: 'help-14-23.avif', x: 1620, y: 678, width: 388, height: 372 },
      { file: 'help-14-24.avif', x: 1620, y: 1098, width: 388, height: 796 },
      { file: 'help-14-25.avif', x: 1620, y: 1942, width: 388, height: 268 },
    ] },
  },
  // TuMee (December 2, 2026). The only sources left are the 2024 portfolio's flat
  // 1024 px boards, so these are 1x: the icon board without its title, three
  // 320 by 568 iPhone screens, six more from the ordering flow, and six of the
  // campaign graphics without words. The ordering screens' typos (Expresso,
  // Deserts, Writre, chages, finalize, Recieved) are fixed by moving letters
  // already in each screen, and the half-typed "34 Nova Ava, San" stops at
  // "34 Nova" so the suggestions below it still match. The cart named the shop
  // "Bakery and Cafe" at another address; its two lines are redrawn in SF to match
  // the menu and the tracker: Bakery & Cafe, 064 Gutkowski Ridges.
  'tumee-01': { file: 'tumee-01.avif', width: 908, height: 674 },
  'tumee-02': {
    file: 'tumee-02.webp', width: 1120, height: 568,
    set: { width: 1120, height: 568, pieces: [
      { file: 'tumee-02-1.avif', x: 0, y: 0, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-02-2.avif', x: 400, y: 0, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-02-3.avif', x: 800, y: 0, width: 320, height: 568, device: 'phone' },
    ] },
  },
  'tumee-09': {
    file: 'tumee-09.webp', width: 1120, height: 1216,
    set: { width: 1120, height: 1216, pieces: [
      { file: 'tumee-09-1.avif', x: 0, y: 0, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-09-2.avif', x: 400, y: 0, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-09-3.avif', x: 800, y: 0, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-09-4.avif', x: 0, y: 648, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-09-5.avif', x: 400, y: 648, width: 320, height: 568, device: 'phone' },
      { file: 'tumee-09-6.avif', x: 800, y: 648, width: 320, height: 568, device: 'phone' },
    ] },
  },
  'tumee-03': { file: 'tumee-03.avif', width: 268, height: 268 },
  'tumee-04': { file: 'tumee-04.avif', width: 268, height: 268 },
  'tumee-05': { file: 'tumee-05.avif', width: 268, height: 268 },
  'tumee-06': { file: 'tumee-06.avif', width: 268, height: 268 },
  'tumee-07': { file: 'tumee-07.avif', width: 268, height: 268 },
  'tumee-08': { file: 'tumee-08.avif', width: 268, height: 268 },
  // Provisioning (December 2, 2026), from copies scrubbed in Figma: a made-up
  // customer, contacts and teammates, initials for the teammates' photos, and the
  // impossible June 31 fixed. The screens show one moment, May 7, 2020: the notes
  // and the last edit are dated then, before the subscription terms that start in
  // June, and the account was created in February 2018, before its first
  // subscription (December 3, 2026).
  'prov-01': { file: 'prov-01.avif', width: 1792, height: 1148 },
  'prov-02': { file: 'prov-02.avif', width: 1682, height: 728 },
  'prov-03': { file: 'prov-03.avif', width: 1682, height: 1050 },
};

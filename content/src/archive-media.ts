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
};

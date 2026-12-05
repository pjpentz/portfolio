// Build step: in every prerendered page, the stylesheets go ahead of the
// modulepreloads.
//
// React hoists the <link rel="modulepreload"> tags that <Scripts /> renders at
// the end of the body into the head, ahead of the stylesheets <Links /> renders
// there. A browser asks for files in the order the head names them, so on a
// slow connection Home's 28 scripts took the bandwidth its 16 stylesheets
// needed, and nothing painted until most of the scripts were in: 4.4 s on slow
// 3G (400 ms, 50 KB/s, HTTP/1.1). With the stylesheets first it paints at
// 2.4 s, and the demos come alive no later. React matches the head's links
// whatever their order, so hydration keeps the ones the page shipped.
//
// Runs from react-router.config.ts's buildEnd; tools/check-build.ts checks the pages.

const LINK = /<link\b[^>]*>/g;
const rel = (tag: string) => /\srel="([^"]*)"/.exec(tag)?.[1];

/** The head's stylesheet links that come after its first modulepreload, and that modulepreload. */
function lateStylesheets(html: string) {
  const end = html.indexOf('</head>');
  const links = end < 0 ? [] : [...html.slice(0, end).matchAll(LINK)];
  const first = links.find(link => rel(link[0]) === 'modulepreload');
  const late = first ? links.filter(link => rel(link[0]) === 'stylesheet' && link.index > first.index) : [];
  return { first, late };
}

/** The page with every stylesheet link in its head moved, in order, to just before its first modulepreload. */
export function stylesheetsFirst(html: string): string {
  const { first, late } = lateStylesheets(html);
  if (!first || !late.length) return html;
  let rest = '';
  let at = first.index;
  for (const link of late) {
    rest += html.slice(at, link.index);
    at = link.index + link[0].length;
  }
  return html.slice(0, first.index) + late.map(link => link[0]).join('') + rest + html.slice(at);
}

/** Whether a page's head names a stylesheet after a modulepreload. */
export const stylesheetAfterScripts = (html: string): boolean => lateStylesheets(html).late.length > 0;

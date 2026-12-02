/**
 * The way back to the Archive from one of its projects, the breadcrumb and
 * "Back to Archive", opens the tab the visitor left, and the site's scroll
 * restoration puts the list where they left it (root.tsx). Only for this visit:
 * a direct visit to a project, as in the prerendered page, leads to All.
 */
let lastSearch = '';

export function rememberArchiveTab(search: string) {
  lastSearch = search;
}

export const archiveHref = () => `/archive${lastSearch}`;

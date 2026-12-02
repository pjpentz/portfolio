/**
 * Keeps a viewer setting in the address, so a link opens the page as it was seen.
 * The entry's state stays: the site's router keys scroll and focus restoration on it.
 */
export function setParam(key: string, value: string | null) {
  const url = new URL(location.href);
  if (value === null) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  history.replaceState(history.state, '', url);
}

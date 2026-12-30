// Merges a vault's page titles (.vault/pages.json) from this device and Drive against the titles
// both had after the last sync. Titles are merged one page at a time, so renames made on different
// devices both survive; when both devices renamed the same page, this device's title wins.

import type { PageTitles } from '../core/pageTitles';

export function mergePageTitles(base: PageTitles, local: PageTitles, remote: PageTitles): PageTitles {
  const merged: Record<string, string> = {};
  const allPaths = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  for (const relativePath of allPaths) {
    const localTitle = local[relativePath];
    const title = localTitle !== base[relativePath] ? localTitle : remote[relativePath];
    if (title !== undefined) merged[relativePath] = title;
  }
  return merged;
}

export function arePageTitlesEqual(first: PageTitles, second: PageTitles): boolean {
  const firstPaths = Object.keys(first);
  return firstPaths.length === Object.keys(second).length && firstPaths.every((relativePath) => first[relativePath] === second[relativePath]);
}

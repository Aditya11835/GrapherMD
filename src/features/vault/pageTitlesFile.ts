// Reads, updates, and prunes a vault's .vault/pages.json title map on disk.

import { readJsonFile, writeJsonFile } from '../../adapters';
import { pageTitlesPath, parsePageTitles, serializePageTitles, type PageTitles } from '../../core/pageTitles';

export async function readPageTitles(vaultRootPath: string): Promise<PageTitles> {
  return parsePageTitles(await readJsonFile(pageTitlesPath(vaultRootPath)));
}

export async function updatePageTitles(
  vaultRootPath: string,
  applyUpdate: (titles: PageTitles) => PageTitles,
): Promise<void> {
  const currentTitles = await readPageTitles(vaultRootPath);
  const nextTitles = applyUpdate(currentTitles);
  if (nextTitles === currentTitles) return;
  await writeJsonFile(pageTitlesPath(vaultRootPath), serializePageTitles(nextTitles));
}

// Drops titles of files that no longer exist (deleted or renamed outside the app), so a new file
// that later takes the same name does not inherit an old title.
export async function prunePageTitles(vaultRootPath: string, existingRelativePaths: string[]): Promise<void> {
  const existingPaths = new Set(existingRelativePaths);
  await updatePageTitles(vaultRootPath, (titles) => {
    const keptEntries = Object.entries(titles).filter(([relativePath]) => existingPaths.has(relativePath));
    return keptEntries.length === Object.keys(titles).length ? titles : Object.fromEntries(keptEntries);
  });
}

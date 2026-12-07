// Model of .vault/pages.json, which stores page titles that differ from their file names.
// Includes lookups, updates, and moving a page's titles along with its sub-pages.

import { isRecord } from './guards';
import { isWithinFolder, joinPath, pageTitleFromPath, replaceFolderPrefix, stripMarkdownExtension } from './paths';
import { VAULT_METADATA_DIR } from './vaultMetadata';

// Page titles are free text, so several pages may share one. File names must be unique and safe on
// every OS, so a title is stored here only when it differs from its file name ("Meeting 2.md" -> "Meeting").
// Keys are vault-relative paths with the ".md" extension, compared exactly.
export type PageTitles = Readonly<Record<string, string>>;

const PAGE_TITLES_FILE = 'pages.json';

export function pageTitlesPath(vaultRootPath: string): string {
  return joinPath(vaultRootPath, VAULT_METADATA_DIR, PAGE_TITLES_FILE);
}

export function parsePageTitles(value: unknown): PageTitles {
  if (!isRecord(value) || !isRecord(value.titles)) return {};
  const titles: Record<string, string> = {};
  for (const [relativePath, title] of Object.entries(value.titles)) {
    if (typeof title === 'string' && title.trim().length > 0) titles[relativePath] = title;
  }
  return titles;
}

export function serializePageTitles(titles: PageTitles): unknown {
  return { version: 1, titles };
}

export function titleForPage(titles: PageTitles, relativePath: string): string {
  return titles[relativePath] ?? pageTitleFromPath(relativePath);
}

export function withPageTitle(titles: PageTitles, relativePath: string, title: string): PageTitles {
  const nextTitles: Record<string, string> = { ...titles };
  if (title === pageTitleFromPath(relativePath)) delete nextTitles[relativePath];
  else nextTitles[relativePath] = title;
  return nextTitles;
}

function belongsToPageNode(relativePath: string, stemPath: string): boolean {
  return stripMarkdownExtension(relativePath) === stemPath || isWithinFolder(relativePath, stemPath);
}

// Splits off the titles of a page and its sub-pages, e.g. when that page moves to the Bin.
export function splitPageNodeTitles(titles: PageTitles, stemPath: string): { nodeTitles: PageTitles; otherTitles: PageTitles } {
  const nodeTitles: Record<string, string> = {};
  const otherTitles: Record<string, string> = {};
  for (const [relativePath, title] of Object.entries(titles)) {
    if (belongsToPageNode(relativePath, stemPath)) nodeTitles[relativePath] = title;
    else otherTitles[relativePath] = title;
  }
  return { nodeTitles, otherTitles };
}

// Re-keys titles after a page (and its sub-page folder) moved from one stem path to another.
export function movePageNodeTitles(titles: PageTitles, fromStemPath: string, toStemPath: string): PageTitles {
  const movedTitles: Record<string, string> = {};
  for (const [relativePath, title] of Object.entries(titles)) {
    const isInNode = belongsToPageNode(relativePath, fromStemPath);
    movedTitles[isInNode ? replaceFolderPrefix(relativePath, fromStemPath, toStemPath) : relativePath] = title;
  }
  return movedTitles;
}

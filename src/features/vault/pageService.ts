import { fileSystem } from '../../adapters';
import { movePageNodeTitles, withPageTitle } from '../../core/pageTitles';
import { getBaseName, getDirName, isWithinFolder, joinPath, replaceFolderPrefix, safeFileStem, stripMarkdownExtension } from '../../core/paths';
import { createExactNameSet, uniqueName } from '../../core/uniqueNames';
import { documentStore, moveActiveFilePath } from '../document';
import { updatePageTitles } from './pageTitlesFile';
import type { VaultPage } from './types';
import { uniquePageStem } from './uniquePaths';
import { refreshPages } from './vaultSession';
import { requireActiveVault, vaultStore } from './vaultStore';

const DEFAULT_PAGE_TITLE = 'Untitled';

function inFolder(folderRelativePath: string, name: string): string {
  return folderRelativePath ? `${folderRelativePath}/${name}` : name;
}

function vaultRelativePaths(): string[] {
  return vaultStore.getState().pages.map((page) => page.relativePath);
}

// New blank pages are numbered ("Untitled 2") so they can be told apart; titles the user types are kept as is.
function defaultTitleIn(folderRelativePath: string): string {
  const siblingTitles = vaultStore
    .getState()
    .pages.filter((page) => getDirName(page.relativePath) === folderRelativePath)
    .map((page) => page.title);
  return uniqueName(DEFAULT_PAGE_TITLE, createExactNameSet(siblingTitles));
}

export async function createPage(parentFolderRelativePath = '', title?: string): Promise<VaultPage> {
  const { rootPath } = requireActiveVault();
  const pageTitle = title?.trim() || defaultTitleIn(parentFolderRelativePath);
  const stem = await uniquePageStem(rootPath, vaultRelativePaths(), parentFolderRelativePath, safeFileStem(pageTitle));
  const relativePath = inFolder(parentFolderRelativePath, `${stem}.md`);

  await fileSystem.writeTextFile(joinPath(rootPath, relativePath), '');
  await updatePageTitles(rootPath, (titles) => withPageTitle(titles, relativePath, pageTitle));
  const createdPage = (await refreshPages()).find((page) => page.relativePath === relativePath);
  if (!createdPage) throw new Error(`Could not find ${relativePath} after creating it.`);
  return createdPage;
}

// Returns where the open page will live after the move, or null when the move does not touch it.
function openPageAfterMove(fromStemPath: string, toStemPath: string): string | null {
  const { activeFilePath } = documentStore.getState();
  const openPage = vaultStore.getState().pages.find((page) => page.path === activeFilePath);
  if (!openPage) return null;
  const isInMovedNode =
    stripMarkdownExtension(openPage.relativePath) === fromStemPath || isWithinFolder(openPage.relativePath, fromStemPath);
  return isInMovedNode ? replaceFolderPrefix(openPage.relativePath, fromStemPath, toStemPath) : null;
}

async function moveNodeOnDisk(rootPath: string, page: VaultPage, toStemPath: string): Promise<void> {
  const fromStemPath = stripMarkdownExtension(page.relativePath);
  const subPageFolder = joinPath(rootPath, fromStemPath);
  await fileSystem.movePath(page.path, joinPath(rootPath, `${toStemPath}.md`));
  if (await fileSystem.pathExists(subPageFolder)) await fileSystem.movePath(subPageFolder, joinPath(rootPath, toStemPath));
}

function isNumberedNameFor(currentStem: string, desiredStem: string): boolean {
  const suffix = currentStem.slice(desiredStem.length);
  return currentStem.startsWith(desiredStem) && /^ \d+$/.test(suffix);
}

async function stemForTitle(rootPath: string, folderRelativePath: string, fromStem: string, desiredStem: string) {
  if (fromStem === desiredStem) return fromStem;
  const freeStem = await uniquePageStem(rootPath, vaultRelativePaths(), folderRelativePath, desiredStem, fromStem);
  // When the name is taken and the file already has a numbered name for it ("Meeting 3"), leave it be.
  return freeStem !== desiredStem && isNumberedNameFor(fromStem, desiredStem) ? fromStem : freeStem;
}

// The title is saved as typed. The file (and its sub-page folder) follows the title when that name
// is free; when another page already uses it, the file gets a numbered name and the title still matches.
export async function renamePage(page: VaultPage, newTitle: string): Promise<void> {
  const { rootPath } = requireActiveVault();
  const folderRelativePath = getDirName(page.relativePath);
  const fromStem = getBaseName(stripMarkdownExtension(page.relativePath));
  const desiredStem = safeFileStem(newTitle);
  const toStem = await stemForTitle(rootPath, folderRelativePath, fromStem, desiredStem);

  const fromStemPath = inFolder(folderRelativePath, fromStem);
  const toStemPath = inFolder(folderRelativePath, toStem);
  const openRelativePathAfterMove = openPageAfterMove(fromStemPath, toStemPath);
  if (toStemPath !== fromStemPath) await moveNodeOnDisk(rootPath, page, toStemPath);
  await updatePageTitles(rootPath, (titles) =>
    withPageTitle(movePageNodeTitles(titles, fromStemPath, toStemPath), `${toStemPath}.md`, newTitle),
  );
  const pages = await refreshPages();
  // The listing gives paths in the platform's own format, so the open page takes its new path from there.
  const movedOpenPage = pages.find((candidate) => candidate.relativePath === openRelativePathAfterMove);
  if (movedOpenPage) moveActiveFilePath(movedOpenPage.path);
}

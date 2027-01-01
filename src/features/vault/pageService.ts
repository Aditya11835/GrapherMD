// Page operations inside a vault: create pages (with a title line and unique file name), create a
// page at a link's path, rename pages (moving the file and sub-page folder with the title), and move
// a page with its sub-pages under another page.

import { fileSystem } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { replaceTitleLine, withTitleLine } from '../../core/markdownFile';
import { movePageNodeTitles, withPageTitle } from '../../core/pageTitles';
import { getBaseName, getDirName, isWithinFolder, joinPath, replaceFolderPrefix, safeFileStem, stripMarkdownExtension } from '../../core/paths';
import { createExactNameSet, uniqueName } from '../../core/uniqueNames';
import { remapTabPaths } from '../document';
import { updatePageTitles } from './pageTitlesFile';
import type { VaultPage } from './types';
import { uniquePageStem } from './uniquePaths';
import { emitPathsMoved, type PathMove } from './vaultEvents';
import { findVaultOfPath, listVaultPages, storeVaultPages } from './vaultPages';
import { requireActiveVault, vaultStore } from './vaultStore';

const DEFAULT_PAGE_TITLE = 'Untitled';

function inFolder(folderRelativePath: string, name: string): string {
  return folderRelativePath ? `${folderRelativePath}/${name}` : name;
}

function pagesOf(vault: VaultRegistryEntry): VaultPage[] {
  return vaultStore.getState().pagesByVaultId[vault.id] ?? [];
}

async function refreshVaultPages(vault: VaultRegistryEntry): Promise<VaultPage[]> {
  const pages = await listVaultPages(vault.rootPath);
  storeVaultPages(vault.id, pages);
  return pages;
}

// New blank pages are numbered ("Untitled 2") so they can be told apart; titles the user types are kept as is.
function defaultTitleIn(vault: VaultRegistryEntry, folderRelativePath: string): string {
  const siblingTitles = pagesOf(vault)
    .filter((page) => getDirName(page.relativePath) === folderRelativePath)
    .map((page) => page.title);
  return uniqueName(DEFAULT_PAGE_TITLE, createExactNameSet(siblingTitles));
}

async function writeNewPage(vault: VaultRegistryEntry, relativePath: string, pageTitle: string): Promise<VaultPage> {
  await fileSystem.writeTextFile(joinPath(vault.rootPath, relativePath), withTitleLine(pageTitle, ''));
  await updatePageTitles(vault.rootPath, (titles) => withPageTitle(titles, relativePath, pageTitle));
  const createdPage = (await refreshVaultPages(vault)).find((page) => page.relativePath === relativePath);
  if (!createdPage) throw new Error(`Could not find ${relativePath} after creating it.`);
  return createdPage;
}

export async function createPage(parentFolderRelativePath = '', title?: string, vault = requireActiveVault()): Promise<VaultPage> {
  const pageTitle = title?.trim() || defaultTitleIn(vault, parentFolderRelativePath);
  const relativePaths = pagesOf(vault).map((page) => page.relativePath);
  const stem = await uniquePageStem(vault.rootPath, relativePaths, parentFolderRelativePath, safeFileStem(pageTitle));
  return writeNewPage(vault, inFolder(parentFolderRelativePath, `${stem}.md`), pageTitle);
}

// Used when a link points at a page that does not exist yet: the page is created exactly there.
export async function createPageAtPath(vault: VaultRegistryEntry, relativePath: string, title: string): Promise<VaultPage> {
  const existingPage = pagesOf(vault).find((page) => page.relativePath === relativePath);
  if (existingPage) return existingPage;
  return writeNewPage(vault, relativePath, title.trim() || stripMarkdownExtension(getBaseName(relativePath)));
}

function isNumberedNameFor(currentStem: string, desiredStem: string): boolean {
  const suffix = currentStem.slice(desiredStem.length);
  return currentStem.startsWith(desiredStem) && /^ \d+$/.test(suffix);
}

async function stemForTitle(vault: VaultRegistryEntry, folderRelativePath: string, fromStem: string, desiredStem: string) {
  if (fromStem === desiredStem) return fromStem;
  const relativePaths = pagesOf(vault).map((page) => page.relativePath);
  const freeStem = await uniquePageStem(vault.rootPath, relativePaths, folderRelativePath, desiredStem, fromStem);
  // When the name is taken and the file already has a numbered name for it ("Meeting 3"), leave it be.
  return freeStem !== desiredStem && isNumberedNameFor(fromStem, desiredStem) ? fromStem : freeStem;
}

// Moves the page file and its sub-page folder; open tabs inside the moved node follow.
async function moveNodeOnDisk(vault: VaultRegistryEntry, fromStemPath: string, toStemPath: string): Promise<PathMove[]> {
  const isInNode = (relativePath: string) => stripMarkdownExtension(relativePath) === fromStemPath || isWithinFolder(relativePath, fromStemPath);
  const movedPages = pagesOf(vault).filter((page) => isInNode(page.relativePath));
  const moves: PathMove[] = [];
  const fileMove = { fromPath: joinPath(vault.rootPath, `${fromStemPath}.md`), toPath: joinPath(vault.rootPath, `${toStemPath}.md`) };
  // A node can be a sub-page folder without a page file of its own.
  if (await fileSystem.pathExists(fileMove.fromPath)) {
    await fileSystem.movePath(fileMove.fromPath, fileMove.toPath);
    moves.push(fileMove);
  }
  const folderMove = { fromPath: joinPath(vault.rootPath, fromStemPath), toPath: joinPath(vault.rootPath, toStemPath) };
  if (await fileSystem.pathExists(folderMove.fromPath)) {
    await fileSystem.movePath(folderMove.fromPath, folderMove.toPath);
    moves.push(folderMove);
  }
  remapTabPaths((filePath) => {
    const movedPage = movedPages.find((page) => page.path === filePath);
    return movedPage ? joinPath(vault.rootPath, replaceFolderPrefix(movedPage.relativePath, fromStemPath, toStemPath)) : null;
  });
  return moves;
}

async function rewriteTitleLineOnDisk(filePath: string, previousTitle: string, nextTitle: string): Promise<void> {
  const nextText = replaceTitleLine(await fileSystem.readTextFile(filePath), previousTitle, nextTitle);
  if (nextText !== null) await fileSystem.writeTextFile(filePath, nextText);
}

// The title is saved as typed. The file (and its sub-page folder) follows the title when that name
// is free; when another page already uses it, the file gets a numbered name and the title still matches.
export async function renamePage(page: VaultPage, newTitle: string): Promise<void> {
  const vault = findVaultOfPath(page.path) ?? requireActiveVault();
  const folderRelativePath = getDirName(page.relativePath);
  const fromStem = getBaseName(stripMarkdownExtension(page.relativePath));
  const toStem = await stemForTitle(vault, folderRelativePath, fromStem, safeFileStem(newTitle));
  const fromStemPath = inFolder(folderRelativePath, fromStem);
  const toStemPath = inFolder(folderRelativePath, toStem);

  const moves = toStemPath === fromStemPath ? [] : await moveNodeOnDisk(vault, fromStemPath, toStemPath);
  await updatePageTitles(vault.rootPath, (titles) =>
    withPageTitle(movePageNodeTitles(titles, fromStemPath, toStemPath), `${toStemPath}.md`, newTitle),
  );
  const renamedFilePath = joinPath(vault.rootPath, `${toStemPath}.md`);
  await rewriteTitleLineOnDisk(renamedFilePath, page.title, newTitle);
  await refreshVaultPages(vault);
  await emitPathsMoved({ moves, retitled: { filePath: renamedFilePath, previousTitle: page.title, nextTitle: newTitle } });
}

export function canMovePageNode(fromStemPath: string, targetFolderRelativePath: string): boolean {
  const isIntoItself = targetFolderRelativePath === fromStemPath || isWithinFolder(targetFolderRelativePath, fromStemPath);
  return !isIntoItself && getDirName(fromStemPath) !== targetFolderRelativePath;
}

// Moves a page and its sub-pages under another page, or to the top of the vault when the target folder
// is ''. It keeps its title; the file gets a numbered name only when the target already uses its name.
export async function movePageNode(fromStemPath: string, targetFolderRelativePath: string, vault = requireActiveVault()): Promise<void> {
  if (!canMovePageNode(fromStemPath, targetFolderRelativePath)) return;
  const fromStem = getBaseName(fromStemPath);
  const relativePaths = pagesOf(vault).map((page) => page.relativePath);
  const toStem = await uniquePageStem(vault.rootPath, relativePaths, targetFolderRelativePath, fromStem);
  const toStemPath = inFolder(targetFolderRelativePath, toStem);
  const moves = await moveNodeOnDisk(vault, fromStemPath, toStemPath);
  await updatePageTitles(vault.rootPath, (titles) => movePageNodeTitles(titles, fromStemPath, toStemPath));
  const previousFolderRelativePath = getDirName(fromStemPath);
  if (previousFolderRelativePath) await fileSystem.removeEmptyFolder(joinPath(vault.rootPath, previousFolderRelativePath));
  await refreshVaultPages(vault);
  await emitPathsMoved({ moves });
}

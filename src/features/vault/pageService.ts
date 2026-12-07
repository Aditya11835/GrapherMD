import { fileSystem, type VaultFileEntry } from '../../adapters';
import {
  fileNameFromPageTitle,
  getDirName,
  isWithinFolder,
  joinPath,
  replaceFolderPrefix,
  stripMarkdownExtension,
} from '../../core/paths';
import { setActiveFilePath } from '../document';
import { refreshPages } from './vaultSession';
import { activePageRelativePath, requireActiveVault, vaultStore } from './vaultStore';

const DEFAULT_PAGE_TITLE = 'Untitled';

function inFolder(folderRelativePath: string, fileName: string): string {
  return folderRelativePath ? `${folderRelativePath}/${fileName}` : fileName;
}

function uniquePageRelativePath(folderRelativePath: string, baseTitle: string): string {
  const takenPaths = new Set(vaultStore.getState().pages.map((page) => page.relativePath.toLowerCase()));
  let candidate = inFolder(folderRelativePath, fileNameFromPageTitle(baseTitle));
  for (let suffix = 2; takenPaths.has(candidate.toLowerCase()); suffix += 1) {
    candidate = inFolder(folderRelativePath, fileNameFromPageTitle(`${baseTitle} ${suffix}`));
  }
  return candidate;
}

function findPageByRelativePath(pages: VaultFileEntry[], relativePath: string): VaultFileEntry | undefined {
  return pages.find((entry) => entry.relativePath.toLowerCase() === relativePath.toLowerCase());
}

export async function createPage(
  parentFolderRelativePath = '',
  title: string = DEFAULT_PAGE_TITLE,
): Promise<VaultFileEntry> {
  const activeVault = requireActiveVault();
  const relativePath = uniquePageRelativePath(parentFolderRelativePath, title);
  await fileSystem.writeTextFile(joinPath(activeVault.rootPath, relativePath), '');
  const createdPage = findPageByRelativePath(await refreshPages(), relativePath);
  if (!createdPage) throw new Error(`Could not find ${relativePath} after creating it.`);
  return createdPage;
}

function remapActivePage(
  previousActivePath: string | null,
  fromRelativePath: string,
  toRelativePath: string,
  pages: VaultFileEntry[],
): void {
  if (!previousActivePath) return;
  const fromFolder = stripMarkdownExtension(fromRelativePath);
  const toFolder = stripMarkdownExtension(toRelativePath);
  const isRenamedPage = previousActivePath.toLowerCase() === fromRelativePath.toLowerCase();
  if (!isRenamedPage && !isWithinFolder(previousActivePath, fromFolder)) return;

  const nextRelativePath = isRenamedPage
    ? toRelativePath
    : replaceFolderPrefix(previousActivePath, fromFolder, toFolder);
  setActiveFilePath(findPageByRelativePath(pages, nextRelativePath)?.path ?? null);
}

// Renames the page file and, when present, its folder of sub-pages so the tree stays intact.
export async function renamePage(page: VaultFileEntry, newTitle: string): Promise<void> {
  const { rootPath } = requireActiveVault();
  const targetRelativePath = inFolder(getDirName(page.relativePath), fileNameFromPageTitle(newTitle));
  if (targetRelativePath === page.relativePath) return;

  const previousActivePath = activePageRelativePath();
  const subPageFolder = joinPath(rootPath, stripMarkdownExtension(page.relativePath));
  await fileSystem.movePath(page.path, joinPath(rootPath, targetRelativePath));
  if (await fileSystem.pathExists(subPageFolder)) {
    await fileSystem.movePath(subPageFolder, joinPath(rootPath, stripMarkdownExtension(targetRelativePath)));
  }
  const pages = await refreshPages();
  remapActivePage(previousActivePath, page.relativePath, targetRelativePath, pages);
}

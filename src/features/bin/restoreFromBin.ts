import { fileSystem } from '../../adapters';
import { binItemDirectory, type BinItem, type PageBinItem, type VaultBinItem } from '../../core/bin';
import { movePageNodeTitles, withPageTitle } from '../../core/pageTitles';
import { getBaseName, getDirName, hasMarkdownExtension, joinPath, safeFileStem, stripMarkdownExtension } from '../../core/paths';
import { notify } from '../notifications';
import {
  emitPathsMoved,
  emitVaultContentChanged,
  listVaultPages,
  openFallbackVault,
  refreshPages,
  refreshVaultList,
  requireVaultsRootPath,
  uniqueFolderPath,
  uniquePageStem,
  updatePageTitles,
  vaultStore,
} from '../vault';
import { saveBinItems } from './binManifest';
import { binStore } from './binStore';

// Restores into the current vaults location; a clashing folder name gets a numeric suffix.
async function restoreVaultItem(vaultsRootPath: string, item: VaultBinItem): Promise<void> {
  const itemDirectory = binItemDirectory(vaultsRootPath, item.id);
  const targetPath = await uniqueFolderPath(vaultsRootPath, item.folderName);
  await fileSystem.movePath(joinPath(itemDirectory, item.folderName), targetPath);
  await fileSystem.removePath(itemDirectory);
}

function missingVaultMessage(item: PageBinItem): string {
  const isVaultInBin = binStore.getState().items.some(
    (binItem) => binItem.kind === 'vault' && binItem.vaultId === item.vaultId,
  );
  return isVaultInBin
    ? `Restore the vault "${item.vaultName}" first, then restore "${item.title}".`
    : `"${item.title}" cannot be restored because its vault "${item.vaultName}" no longer exists.`;
}

function inFolder(folderRelativePath: string, name: string): string {
  return folderRelativePath ? `${folderRelativePath}/${name}` : name;
}

// The restored page keeps its title even when its file has to take a numbered name.
async function restoreTitles(vaultRootPath: string, item: PageBinItem, fromStemPath: string, toStemPath: string) {
  const pageRelativePath = item.originalRelativePaths.find(hasMarkdownExtension);
  const pageTitle = item.titles[`${fromStemPath}.md`] ?? getBaseName(fromStemPath);
  await updatePageTitles(vaultRootPath, (titles) => {
    const mergedTitles = { ...titles, ...movePageNodeTitles(item.titles, fromStemPath, toStemPath) };
    return pageRelativePath ? withPageTitle(mergedTitles, `${toStemPath}.md`, pageTitle) : mergedTitles;
  });
}

// Keeps the original file name when it is free; otherwise numbers from the title ("Meeting 4", not "Meeting 3 2").
async function restoredStemFor(vaultRootPath: string, item: PageBinItem, fromStemPath: string): Promise<string> {
  const vaultRelativePaths = (await listVaultPages(vaultRootPath)).map((page) => page.relativePath);
  const folderRelativePath = getDirName(fromStemPath);
  const originalStem = getBaseName(fromStemPath);
  const freeStem = await uniquePageStem(vaultRootPath, vaultRelativePaths, folderRelativePath, originalStem);
  if (freeStem === originalStem) return originalStem;
  const pageTitle = item.titles[`${fromStemPath}.md`] ?? originalStem;
  return uniquePageStem(vaultRootPath, vaultRelativePaths, folderRelativePath, safeFileStem(pageTitle));
}

// Restores the page and its sub-pages under their original parent page, renumbering the file on a clash.
async function restorePageItem(vaultsRootPath: string, item: PageBinItem): Promise<void> {
  const vault = vaultStore.getState().vaults.find((entry) => entry.id === item.vaultId);
  if (!vault) throw new Error(missingVaultMessage(item));

  const [primaryRelativePath = ''] = item.originalRelativePaths;
  const fromStemPath = stripMarkdownExtension(primaryRelativePath);
  const folderRelativePath = getDirName(fromStemPath);
  const restoredStem = await restoredStemFor(vault.rootPath, item, fromStemPath);
  const toStemPath = inFolder(folderRelativePath, restoredStem);
  const itemDirectory = binItemDirectory(vaultsRootPath, item.id);

  for (const relativePath of item.originalRelativePaths) {
    const targetPath = joinPath(vault.rootPath, hasMarkdownExtension(relativePath) ? `${toStemPath}.md` : toStemPath);
    await fileSystem.movePath(joinPath(itemDirectory, getBaseName(relativePath)), targetPath);
  }
  await fileSystem.removePath(itemDirectory);
  await restoreTitles(vault.rootPath, item, fromStemPath, toStemPath);
  // Links written before the page was binned still point at its old name; they follow the new one.
  if (toStemPath !== fromStemPath) {
    const moves = [
      { fromPath: joinPath(vault.rootPath, `${fromStemPath}.md`), toPath: joinPath(vault.rootPath, `${toStemPath}.md`) },
      { fromPath: joinPath(vault.rootPath, fromStemPath), toPath: joinPath(vault.rootPath, toStemPath) },
    ];
    await emitPathsMoved({ moves });
  }
}

async function restoreItem(vaultsRootPath: string, item: BinItem): Promise<void> {
  if (item.kind === 'vault') await restoreVaultItem(vaultsRootPath, item);
  else await restorePageItem(vaultsRootPath, item);
}

// Vaults are restored before pages so a page and its vault can be restored together.
export async function restoreBinItems(itemIds: ReadonlySet<string>): Promise<void> {
  const vaultsRootPath = requireVaultsRootPath();
  const selectedItems = binStore.getState().items.filter((item) => itemIds.has(item.id));
  const orderedItems = [
    ...selectedItems.filter((item) => item.kind === 'vault'),
    ...selectedItems.filter((item) => item.kind === 'page'),
  ];
  const restoredIds = new Set<string>();
  const failureMessages: string[] = [];

  for (const item of orderedItems) {
    try {
      await restoreItem(vaultsRootPath, item);
      restoredIds.add(item.id);
      if (item.kind === 'vault') await refreshVaultList(false);
    } catch (error) {
      failureMessages.push(error instanceof Error ? error.message : `Could not restore "${item.title}".`);
    }
  }

  await saveBinItems(vaultsRootPath, binStore.getState().items.filter((item) => !restoredIds.has(item.id)));
  if (vaultStore.getState().activeVault) await refreshPages();
  else await openFallbackVault();
  await emitVaultContentChanged();
  if (failureMessages.length > 0) notify(failureMessages.join(' '), 'error');
}

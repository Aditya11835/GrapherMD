// Restores Bin items to their original places: vaults first, then pages. Restored pages whose name
// is taken get a numbered name from their title, and links to them are updated.

import { fileSystem } from '../../adapters';
import { binItemDirectory, type BinItem, type PageBinItem, type VaultBinItem } from '../../core/bin';
import { emitLocalChangeToSync } from '../../core/localChangeEvents';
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
async function restoreVaultItem(vaultsRootPath: string, binItem: VaultBinItem): Promise<void> {
  const itemDirectory = binItemDirectory(vaultsRootPath, binItem.id);
  const targetPath = await uniqueFolderPath(vaultsRootPath, binItem.folderName);
  await fileSystem.movePath(joinPath(itemDirectory, binItem.folderName), targetPath);
  await fileSystem.removePath(itemDirectory);
}

function missingVaultMessage(binItem: PageBinItem): string {
  const isVaultInBin = binStore.getState().items.some(
    (candidate) => candidate.kind === 'vault' && candidate.vaultId === binItem.vaultId,
  );
  return isVaultInBin
    ? `Restore the vault "${binItem.vaultName}" first, then restore "${binItem.title}".`
    : `"${binItem.title}" cannot be restored because its vault "${binItem.vaultName}" no longer exists.`;
}

function inFolder(folderRelativePath: string, name: string): string {
  return folderRelativePath ? `${folderRelativePath}/${name}` : name;
}

// The restored page keeps its title even when its file has to take a numbered name.
async function restoreTitles(vaultRootPath: string, binItem: PageBinItem, fromStemPath: string, toStemPath: string) {
  const pageRelativePath = binItem.originalRelativePaths.find(hasMarkdownExtension);
  const pageTitle = binItem.titles[`${fromStemPath}.md`] ?? getBaseName(fromStemPath);
  await updatePageTitles(vaultRootPath, (titles) => {
    const mergedTitles = { ...titles, ...movePageNodeTitles(binItem.titles, fromStemPath, toStemPath) };
    return pageRelativePath ? withPageTitle(mergedTitles, `${toStemPath}.md`, pageTitle) : mergedTitles;
  });
}

// Keeps the original file name when it is free; otherwise numbers from the title ("Meeting 4", not "Meeting 3 2").
async function restoredStemFor(vaultRootPath: string, binItem: PageBinItem, fromStemPath: string): Promise<string> {
  const vaultRelativePaths = (await listVaultPages(vaultRootPath)).map((page) => page.relativePath);
  const folderRelativePath = getDirName(fromStemPath);
  const originalStem = getBaseName(fromStemPath);
  const freeStem = await uniquePageStem(vaultRootPath, vaultRelativePaths, folderRelativePath, originalStem);
  if (freeStem === originalStem) return originalStem;
  const pageTitle = binItem.titles[`${fromStemPath}.md`] ?? originalStem;
  return uniquePageStem(vaultRootPath, vaultRelativePaths, folderRelativePath, safeFileStem(pageTitle));
}

// Restores the page and its sub-pages under their original parent page, renumbering the file on a clash.
async function restorePageItem(vaultsRootPath: string, binItem: PageBinItem): Promise<void> {
  const vault = vaultStore.getState().vaults.find((entry) => entry.id === binItem.vaultId);
  if (!vault) throw new Error(missingVaultMessage(binItem));

  const [primaryRelativePath = ''] = binItem.originalRelativePaths;
  const fromStemPath = stripMarkdownExtension(primaryRelativePath);
  const folderRelativePath = getDirName(fromStemPath);
  const restoredStem = await restoredStemFor(vault.rootPath, binItem, fromStemPath);
  const toStemPath = inFolder(folderRelativePath, restoredStem);
  const itemDirectory = binItemDirectory(vaultsRootPath, binItem.id);

  for (const relativePath of binItem.originalRelativePaths) {
    const targetPath = joinPath(vault.rootPath, hasMarkdownExtension(relativePath) ? `${toStemPath}.md` : toStemPath);
    await fileSystem.movePath(joinPath(itemDirectory, getBaseName(relativePath)), targetPath);
  }
  await fileSystem.removePath(itemDirectory);
  await restoreTitles(vault.rootPath, binItem, fromStemPath, toStemPath);
  // Links written before the page was binned still point at its old name; they follow the new one.
  if (toStemPath !== fromStemPath) {
    const moves = [
      { fromPath: joinPath(vault.rootPath, `${fromStemPath}.md`), toPath: joinPath(vault.rootPath, `${toStemPath}.md`) },
      { fromPath: joinPath(vault.rootPath, fromStemPath), toPath: joinPath(vault.rootPath, toStemPath) },
    ];
    await emitPathsMoved({ moves });
  }
}

async function restoreItem(vaultsRootPath: string, binItem: BinItem): Promise<void> {
  if (binItem.kind === 'vault') await restoreVaultItem(vaultsRootPath, binItem);
  else await restorePageItem(vaultsRootPath, binItem);
}

// Vaults are restored before pages so a page and its vault can be restored together.
export async function restoreBinItems(itemIds: ReadonlySet<string>): Promise<void> {
  const vaultsRootPath = requireVaultsRootPath();
  const selectedItems = binStore.getState().items.filter((binItem) => itemIds.has(binItem.id));
  const orderedItems = [
    ...selectedItems.filter((binItem) => binItem.kind === 'vault'),
    ...selectedItems.filter((binItem) => binItem.kind === 'page'),
  ];
  const restoredIds = new Set<string>();
  const failureMessages: string[] = [];

  for (const binItem of orderedItems) {
    try {
      await restoreItem(vaultsRootPath, binItem);
      restoredIds.add(binItem.id);
      if (binItem.kind === 'vault') await refreshVaultList(false);
    } catch (error) {
      failureMessages.push(error instanceof Error ? error.message : `Could not restore "${binItem.title}".`);
    }
  }

  await saveBinItems(vaultsRootPath, binStore.getState().items.filter((binItem) => !restoredIds.has(binItem.id)));
  if (vaultStore.getState().activeVault) await refreshPages();
  else await openFallbackVault();
  await emitVaultContentChanged();
  if (restoredIds.size > 0) emitLocalChangeToSync();
  if (failureMessages.length > 0) notify(failureMessages.join(' '), 'error');
}

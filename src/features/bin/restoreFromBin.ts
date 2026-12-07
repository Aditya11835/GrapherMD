import { fileSystem } from '../../adapters';
import { binItemDirectory, type BinItem, type PageBinItem, type VaultBinItem } from '../../core/bin';
import { getBaseName, getDirName, hasMarkdownExtension, joinPath, stripMarkdownExtension } from '../../core/paths';
import { notify } from '../notifications';
import {
  openFallbackVault,
  refreshPages,
  refreshVaultList,
  requireVaultsRootPath,
  uniqueFolderPath,
  uniquePageStem,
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

// Restores the page and its sub-pages under their original parent page, renaming on a clash.
async function restorePageItem(vaultsRootPath: string, item: PageBinItem): Promise<void> {
  const vault = vaultStore.getState().vaults.find((entry) => entry.id === item.vaultId);
  if (!vault) throw new Error(missingVaultMessage(item));

  const [primaryRelativePath = ''] = item.originalRelativePaths;
  const parentPath = joinPath(vault.rootPath, getDirName(primaryRelativePath));
  const restoredStem = await uniquePageStem(parentPath, stripMarkdownExtension(getBaseName(primaryRelativePath)));
  const itemDirectory = binItemDirectory(vaultsRootPath, item.id);

  for (const relativePath of item.originalRelativePaths) {
    const targetName = hasMarkdownExtension(relativePath) ? `${restoredStem}.md` : restoredStem;
    await fileSystem.movePath(joinPath(itemDirectory, getBaseName(relativePath)), joinPath(parentPath, targetName));
  }
  await fileSystem.removePath(itemDirectory);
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
  if (failureMessages.length > 0) notify(failureMessages.join(' '), 'error');
}

// Moves files that sync found deleted on another device into this device's Bin, one Bin item per
// file, in any vault (not only the open one), so each can be restored on its own.

import { fileSystem } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { binItemDirectory, type PageBinItem } from '../../core/bin';
import { titleForPage } from '../../core/pageTitles';
import { getBaseName, hasMarkdownExtension, isSamePath, joinPath } from '../../core/paths';
import { closeTabs, tabsStore } from '../document';
import { readPageTitles, requireVaultsRootPath } from '../vault';
import { saveBinItems } from './binManifest';
import { binStore } from './binStore';

function binItemFor(vault: VaultRegistryEntry, relativePath: string, title: string): PageBinItem {
  return {
    kind: 'page',
    id: crypto.randomUUID(),
    title,
    deletedAt: new Date().toISOString(),
    vaultId: vault.id,
    vaultName: vault.name,
    originalRelativePaths: [relativePath],
    titles: hasMarkdownExtension(relativePath) ? { [relativePath]: title } : {},
    parentTitles: [],
  };
}

export async function moveSyncedFilesToBin(vault: VaultRegistryEntry, relativePaths: string[]): Promise<void> {
  const vaultsRootPath = requireVaultsRootPath();
  const titles = await readPageTitles(vault.rootPath);
  const filePaths = relativePaths.map((relativePath) => joinPath(vault.rootPath, relativePath));
  closeTabs(new Set(tabsStore.getState().tabs.filter((tab) => filePaths.some((filePath) => isSamePath(filePath, tab.filePath))).map((tab) => tab.id)));

  const binnedItems: PageBinItem[] = [];
  for (const relativePath of relativePaths) {
    const sourcePath = joinPath(vault.rootPath, relativePath);
    if (!(await fileSystem.pathExists(sourcePath))) continue;
    const title = hasMarkdownExtension(relativePath) ? titleForPage(titles, relativePath) : getBaseName(relativePath);
    const binItem = binItemFor(vault, relativePath, title);
    await fileSystem.movePath(sourcePath, joinPath(binItemDirectory(vaultsRootPath, binItem.id), getBaseName(relativePath)));
    binnedItems.push(binItem);
  }
  if (binnedItems.length > 0) await saveBinItems(vaultsRootPath, [...binStore.getState().items, ...binnedItems]);
}

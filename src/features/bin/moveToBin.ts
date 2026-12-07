import { fileSystem } from '../../adapters';
import { binItemDirectory, type BinItem } from '../../core/bin';
import { getBaseName, isWithinFolder, joinPath } from '../../core/paths';
import { setActiveFilePath } from '../document';
import {
  activePageRelativePath,
  refreshPages,
  refreshVaultList,
  requireActiveVault,
  requireVaultsRootPath,
  vaultStore,
} from '../vault';
import { saveBinItems } from './binManifest';
import { binStore } from './binStore';
import type { BinnableNode } from './types';

async function addBinItem(vaultsRootPath: string, item: BinItem): Promise<void> {
  await saveBinItems(vaultsRootPath, [...binStore.getState().items, item]);
}

function closeIfActiveInside(node: BinnableNode): void {
  const activeRelativePath = activePageRelativePath();
  if (!activeRelativePath) return;
  const isActivePage = node.page?.relativePath === activeRelativePath;
  if (isActivePage || isWithinFolder(activeRelativePath, node.folderRelativePath)) setActiveFilePath(null);
}

// Moves a page file and its sub-page folder into <vaults location>/.bin/<id>/ as one Bin item.
export async function movePageNodeToBin(node: BinnableNode): Promise<void> {
  const activeVault = requireActiveVault();
  const vaultsRootPath = requireVaultsRootPath();
  const itemId = crypto.randomUUID();
  const itemDirectory = binItemDirectory(vaultsRootPath, itemId);
  const candidatePaths = [node.page?.relativePath, node.folderRelativePath].filter(
    (relativePath): relativePath is string => Boolean(relativePath),
  );
  closeIfActiveInside(node);

  const movedPaths: string[] = [];
  try {
    for (const relativePath of candidatePaths) {
      const sourcePath = joinPath(activeVault.rootPath, relativePath);
      if (!(await fileSystem.pathExists(sourcePath))) continue;
      await fileSystem.movePath(sourcePath, joinPath(itemDirectory, getBaseName(relativePath)));
      movedPaths.push(relativePath);
    }
  } finally {
    if (movedPaths.length > 0) {
      await addBinItem(vaultsRootPath, {
        kind: 'page',
        id: itemId,
        title: node.title,
        deletedAt: new Date().toISOString(),
        vaultId: activeVault.id,
        vaultName: activeVault.name,
        originalRelativePaths: movedPaths,
      });
    }
    await refreshPages();
  }
}

export async function moveVaultToBin(vaultId: string): Promise<void> {
  const vaultEntry = vaultStore.getState().vaults.find((vault) => vault.id === vaultId);
  if (!vaultEntry) return;

  const vaultsRootPath = requireVaultsRootPath();
  const itemId = crypto.randomUUID();
  const folderName = getBaseName(vaultEntry.rootPath);
  await fileSystem.movePath(vaultEntry.rootPath, joinPath(binItemDirectory(vaultsRootPath, itemId), folderName));
  await addBinItem(vaultsRootPath, {
    kind: 'vault',
    id: itemId,
    title: vaultEntry.name,
    deletedAt: new Date().toISOString(),
    vaultId,
    folderName,
  });
  await refreshVaultList(false);
}

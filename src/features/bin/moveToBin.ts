import { fileSystem } from '../../adapters';
import { binItemDirectory, type BinItem } from '../../core/bin';
import { splitPageNodeTitles, type PageTitles } from '../../core/pageTitles';
import { getBaseName, isWithinFolder, joinPath } from '../../core/paths';
import { setActiveFilePath } from '../document';
import {
  activePageRelativePath,
  refreshPages,
  refreshVaultList,
  requireActiveVault,
  requireVaultsRootPath,
  updatePageTitles,
  vaultStore,
} from '../vault';
import { saveBinItems } from './binManifest';
import { binStore } from './binStore';
import type { BinnableNode } from './types';

// Takes the titles of the binned page and its sub-pages out of the vault so the Bin item can carry them.
async function takePageNodeTitles(vaultRootPath: string, stemPath: string): Promise<PageTitles> {
  let nodeTitles: PageTitles = {};
  await updatePageTitles(vaultRootPath, (titles) => {
    const splitTitles = splitPageNodeTitles(titles, stemPath);
    nodeTitles = splitTitles.nodeTitles;
    return Object.keys(nodeTitles).length === 0 ? titles : splitTitles.otherTitles;
  });
  return nodeTitles;
}

function ancestorTitles(stemPath: string): string[] {
  const { pages } = vaultStore.getState();
  const segments = stemPath.split('/').slice(0, -1);
  return segments.map((segment, index) => {
    const ancestorRelativePath = `${segments.slice(0, index + 1).join('/')}.md`;
    return pages.find((page) => page.relativePath === ancestorRelativePath)?.title ?? segment;
  });
}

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
        titles: { ...(await takePageNodeTitles(activeVault.rootPath, node.folderRelativePath)) },
        parentTitles: ancestorTitles(node.folderRelativePath),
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

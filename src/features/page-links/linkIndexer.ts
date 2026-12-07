// Builds the links index: reads each page's outgoing links (reusing unchanged entries from
// .vault/links-index.json), keeps the in-memory index current, and updates single files after saves.

import { fileSystem, readJsonFile, writeJsonFile } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { resolveLinkTarget } from '../../core/linkPaths';
import { findMarkdownLinks } from '../../core/markdownText';
import { isPathInside, joinPath, toPosixPath } from '../../core/paths';
import { linksIndexPath, parseLinksIndex, type LinksIndex } from '../../core/vaultMetadata';
import { findVaultOfPath, vaultStore, type VaultPage } from '../vault';
import { dropVaultsExcept, replaceVaultEntries, setIndexedPage, type IndexedPage } from './linkIndexStore';

function toIndexPath(vaultsRootPath: string, absolutePath: string): string {
  const rootPath = toPosixPath(vaultsRootPath).replace(/\/+$/, '');
  return isPathInside(rootPath, absolutePath) ? toPosixPath(absolutePath).slice(rootPath.length + 1) : toPosixPath(absolutePath);
}

function fromIndexPath(vaultsRootPath: string, indexPath: string): string {
  const isAbsolute = indexPath.startsWith('/') || /^[a-z]:\//i.test(indexPath);
  return isAbsolute ? indexPath : joinPath(vaultsRootPath, indexPath);
}

export async function readLinkTargets(filePath: string): Promise<string[]> {
  const fileText = await fileSystem.readTextFile(filePath);
  const targets = findMarkdownLinks(fileText).map((link) => resolveLinkTarget(filePath, link.href));
  return [...new Set(targets.filter((target): target is string => target !== null))];
}

async function targetsFor(page: VaultPage, previousIndex: LinksIndex, vaultsRootPath: string): Promise<string[]> {
  const previousEntry = previousIndex.pages[page.relativePath];
  if (previousEntry && previousEntry.modifiedAt === page.modifiedAt) {
    return previousEntry.outgoing.map((indexPath) => fromIndexPath(vaultsRootPath, indexPath));
  }
  try {
    return await readLinkTargets(page.path);
  } catch {
    return [];
  }
}

// Reuses entries of unchanged files and reads only the rest; the file is written only when it changed.
async function indexVault(vault: VaultRegistryEntry, pages: VaultPage[], vaultsRootPath: string): Promise<void> {
  const indexFilePath = linksIndexPath(vault.rootPath);
  const previousIndex = parseLinksIndex(await readJsonFile(indexFilePath));
  const nextIndex: LinksIndex = { version: 2, pages: {} };
  const entries = new Map<string, IndexedPage>();
  for (const page of pages) {
    const targets = await targetsFor(page, previousIndex, vaultsRootPath);
    entries.set(page.path, { vaultId: vault.id, targets });
    nextIndex.pages[page.relativePath] = { modifiedAt: page.modifiedAt, outgoing: targets.map((target) => toIndexPath(vaultsRootPath, target)) };
  }
  replaceVaultEntries(vault.id, entries);
  if (JSON.stringify(nextIndex) !== JSON.stringify(previousIndex)) await writeJsonFile(indexFilePath, nextIndex);
}

export async function rebuildLinksIndex(): Promise<void> {
  const { vaults, pagesByVaultId, appConfig } = vaultStore.getState();
  const vaultsRootPath = appConfig.vaultsRootPath;
  if (!vaultsRootPath) return;
  dropVaultsExcept(new Set(vaults.map((vault) => vault.id)));
  for (const vault of vaults) {
    const pages = pagesByVaultId[vault.id];
    if (pages) await indexVault(vault, pages, vaultsRootPath);
  }
}

const UNKNOWN_MODIFIED_AT = -1;

// The listing's modification time is from before the save, so the entry is stored with an unknown
// time: the next rebuild reads the file again instead of trusting a stale entry.
export async function reindexFile(filePath: string): Promise<void> {
  const vault = findVaultOfPath(filePath);
  const vaultsRootPath = vaultStore.getState().appConfig.vaultsRootPath;
  if (!vault || !vaultsRootPath) return;
  const targets = await readLinkTargets(filePath);
  setIndexedPage(filePath, { vaultId: vault.id, targets });
  const indexFilePath = linksIndexPath(vault.rootPath);
  const linksIndex = parseLinksIndex(await readJsonFile(indexFilePath));
  const relativePath = toPosixPath(filePath).slice(toPosixPath(vault.rootPath).replace(/\/+$/, '').length + 1);
  linksIndex.pages[relativePath] = { modifiedAt: UNKNOWN_MODIFIED_AT, outgoing: targets.map((target) => toIndexPath(vaultsRootPath, target)) };
  await writeJsonFile(indexFilePath, linksIndex);
}

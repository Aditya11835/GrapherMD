// Page listings for every vault: scans pages with their titles, stores them, keeps open tabs' paths
// and titles in step, and finds which vault and page a file belongs to.

import { fileSystem } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { titleForPage } from '../../core/pageTitles';
import { isPathInside, isSamePath, toPosixPath } from '../../core/paths';
import { remapTabPaths, setTabTitles } from '../document';
import { readPageTitles } from './pageTitlesFile';
import type { VaultPage } from './types';
import { vaultStore } from './vaultStore';

const pageCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export async function listVaultPages(vaultRootPath: string): Promise<VaultPage[]> {
  const [files, titles] = await Promise.all([fileSystem.listMarkdownFiles(vaultRootPath), readPageTitles(vaultRootPath)]);
  return files
    .map(({ path, relativePath, modifiedAt }) => ({ path, relativePath, modifiedAt, title: titleForPage(titles, relativePath) }))
    .sort((first, second) => pageCollator.compare(first.relativePath, second.relativePath));
}

// Tabs take the listing's exact path (renderer-joined paths use "/" even on Windows) and current title.
function syncTabs(pages: VaultPage[]): void {
  remapTabPaths((filePath) => pages.find((page) => isSamePath(page.path, filePath))?.path ?? null);
  setTabTitles((filePath) => pages.find((page) => page.path === filePath)?.title ?? null);
}

// Stores one vault's pages; open tabs of that vault pick up title changes.
export function storeVaultPages(vaultId: string, pages: VaultPage[]): void {
  const { activeVault, pagesByVaultId } = vaultStore.getState();
  const isActiveVault = activeVault?.id === vaultId;
  vaultStore.setState({ pagesByVaultId: { ...pagesByVaultId, [vaultId]: pages }, ...(isActiveVault ? { pages } : {}) });
  syncTabs(pages);
}

export async function refreshAllVaultPages(): Promise<void> {
  const { vaults } = vaultStore.getState();
  const pageLists = await Promise.all(vaults.map((vault) => listVaultPages(vault.rootPath)));
  const pagesByVaultId = Object.fromEntries(vaults.map((vault, index) => [vault.id, pageLists[index] ?? []]));
  const activeVaultId = vaultStore.getState().activeVault?.id;
  vaultStore.setState({ pagesByVaultId, ...(activeVaultId && pagesByVaultId[activeVaultId] ? { pages: pagesByVaultId[activeVaultId] } : {}) });
  for (const pages of pageLists) syncTabs(pages);
}

export function findVaultOfPath(filePath: string): VaultRegistryEntry | null {
  return vaultStore.getState().vaults.find((vault) => isPathInside(vault.rootPath, toPosixPath(filePath))) ?? null;
}

export interface LocatedPage {
  vault: VaultRegistryEntry;
  page: VaultPage;
}

export function locatePage(filePath: string): LocatedPage | null {
  const vault = findVaultOfPath(filePath);
  if (!vault) return null;
  const page = vaultStore.getState().pagesByVaultId[vault.id]?.find((candidate) => isSamePath(candidate.path, filePath));
  return page ? { vault, page } : null;
}

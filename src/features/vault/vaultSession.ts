// Vault session lifecycle: loading the vaults location at start, choosing it on first run, opening
// and switching vaults, and rescanning when the window regains focus.

import { useEffect } from 'react';
import { fileSystem, platformShell } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { emitLocalChangeToSync } from '../../core/localChangeEvents';
import { isSamePath } from '../../core/paths';
import { remapTabPaths } from '../document';
import { notify, notifyError } from '../notifications';
import { prunePageTitles } from './pageTitlesFile';
import { listVaultPages, refreshAllVaultPages, storeVaultPages } from './vaultPages';
import type { VaultPage } from './types';
import { scanVaults } from './vaultScanner';
import { requireActiveVault, updateAppConfig, vaultStore } from './vaultStore';

async function openVault(vaultEntry: VaultRegistryEntry): Promise<void> {
  const pages = await listVaultPages(vaultEntry.rootPath);
  await prunePageTitles(vaultEntry.rootPath, pages.map((page) => page.relativePath));
  vaultStore.setState({ status: 'ready', activeVault: vaultEntry });
  storeVaultPages(vaultEntry.id, pages);

  if (vaultStore.getState().appConfig.activeVaultId !== vaultEntry.id) {
    await updateAppConfig((config) => ({ ...config, activeVaultId: vaultEntry.id }));
  }
}

export async function openFallbackVault(): Promise<void> {
  const [fallbackVault] = vaultStore.getState().vaults;
  if (fallbackVault) {
    await openVault(fallbackVault);
    return;
  }
  vaultStore.setState({ status: 'ready', activeVault: null, pages: [] });
}

function describeRemovedVaults(removedVaults: VaultRegistryEntry[]): string {
  if (removedVaults.length === 1) {
    return `"${removedVaults[0]?.name}" is no longer in your vaults folder, so it was removed from the list.`;
  }
  return `${removedVaults.length} vaults are no longer in your vaults folder, so they were removed from the list.`;
}

// A vault folder moved (rename or relocation): open tabs of its pages follow to the new paths.
function followMovedVaults(previousVaults: VaultRegistryEntry[], scannedVaults: VaultRegistryEntry[]): void {
  const { pagesByVaultId } = vaultStore.getState();
  for (const scanned of scannedVaults) {
    const previous = previousVaults.find((vault) => vault.id === scanned.id);
    if (!previous || previous.rootPath === scanned.rootPath) continue;
    const previousPages = pagesByVaultId[scanned.id] ?? [];
    remapTabPaths((filePath) => {
      const page = previousPages.find((candidate) => isSamePath(candidate.path, filePath));
      return page ? `${scanned.rootPath}/${page.relativePath}` : null;
    });
  }
}

// Rescans the vaults location. Vaults deleted or moved out of it disappear from the app.
export async function refreshVaultList(shouldNotifyRemovals = true): Promise<void> {
  const { vaultsRootPath } = vaultStore.getState().appConfig;
  if (!vaultsRootPath) return;

  const previousVaults = vaultStore.getState().vaults;
  const scannedVaults = await scanVaults(vaultsRootPath);
  followMovedVaults(previousVaults, scannedVaults);
  vaultStore.setState({ vaults: scannedVaults });
  await refreshAllVaultPages();

  const removedVaults = previousVaults.filter((vault) => !scannedVaults.some((scanned) => scanned.id === vault.id));
  if (shouldNotifyRemovals && removedVaults.length > 0) notify(describeRemovedVaults(removedVaults));

  const { activeVault } = vaultStore.getState();
  if (!activeVault) return;
  const currentEntry = scannedVaults.find((vault) => vault.id === activeVault.id);
  if (!currentEntry) {
    await openFallbackVault();
    return;
  }
  if (currentEntry.rootPath !== activeVault.rootPath || currentEntry.name !== activeVault.name) {
    vaultStore.setState({ activeVault: currentEntry, pages: vaultStore.getState().pagesByVaultId[currentEntry.id] ?? [] });
  }
}

async function loadVaultsLocation(vaultsRootPath: string): Promise<void> {
  await fileSystem.ensureDirectory(vaultsRootPath);
  await refreshVaultList(false);
  const { vaults, appConfig } = vaultStore.getState();
  const activeEntry = vaults.find((vault) => vault.id === appConfig.activeVaultId);
  if (activeEntry) await openVault(activeEntry);
  else await openFallbackVault();
}

export async function initializeVaults(): Promise<void> {
  try {
    const appConfig = await platformShell.readAppConfig();
    vaultStore.setState({ appConfig });
    if (!appConfig.vaultsRootPath) {
      vaultStore.setState({ status: 'needs-location' });
      return;
    }
    await loadVaultsLocation(appConfig.vaultsRootPath);
  } catch (error) {
    vaultStore.setState({ status: 'ready', activeVault: null, pages: [] });
    notifyError(error, 'Could not load your vaults.');
  }
}

// First-run choice of where vaults live. Later changes go through relocation in settings.
export async function chooseVaultsLocation(vaultsRootPath: string): Promise<void> {
  await fileSystem.ensureDirectory(vaultsRootPath);
  await updateAppConfig((config) => ({ ...config, vaultsRootPath }));
  await loadVaultsLocation(vaultsRootPath);
}

export function useVaultListRefreshOnFocus(): void {
  useEffect(() => {
    const rescanOnFocus = () => void refreshVaultList();
    window.addEventListener('focus', rescanOnFocus);
    return () => window.removeEventListener('focus', rescanOnFocus);
  }, []);
}

export async function switchVault(vaultId: string): Promise<void> {
  await refreshVaultList();
  const vaultEntry = vaultStore.getState().vaults.find((vault) => vault.id === vaultId);
  if (!vaultEntry || vaultEntry.id === vaultStore.getState().activeVault?.id) return;
  try {
    await openVault(vaultEntry);
    emitLocalChangeToSync();
  } catch (error) {
    notifyError(error, `Could not open "${vaultEntry.name}".`);
  }
}

export async function refreshPages(): Promise<VaultPage[]> {
  const activeVault = requireActiveVault();
  const pages = await listVaultPages(activeVault.rootPath);
  storeVaultPages(activeVault.id, pages);
  return pages;
}

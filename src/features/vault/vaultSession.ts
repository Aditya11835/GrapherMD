import { useEffect } from 'react';
import { fileSystem, platformShell, type VaultFileEntry } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { setActiveFilePath } from '../document';
import { notify, notifyError } from '../notifications';
import { scanVaults } from './vaultScanner';
import { activePageRelativePath, requireActiveVault, updateAppConfig, vaultStore } from './vaultStore';

const pageCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

async function listSortedPages(vaultRootPath: string): Promise<VaultFileEntry[]> {
  const pages = await fileSystem.listMarkdownFiles(vaultRootPath);
  return pages.sort((first, second) => pageCollator.compare(first.relativePath, second.relativePath));
}

// Opens a vault; when preservedRelativePath is given the same page stays open (used after moves).
async function openVault(vaultEntry: VaultRegistryEntry, preservedRelativePath: string | null = null): Promise<void> {
  const pages = await listSortedPages(vaultEntry.rootPath);
  const preservedPage = pages.find((page) => page.relativePath === preservedRelativePath);
  setActiveFilePath(preservedPage?.path ?? null);
  vaultStore.setState({ status: 'ready', activeVault: vaultEntry, pages });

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
  setActiveFilePath(null);
  vaultStore.setState({ status: 'ready', activeVault: null, pages: [] });
}

function describeRemovedVaults(removedVaults: VaultRegistryEntry[]): string {
  if (removedVaults.length === 1) {
    return `"${removedVaults[0]?.name}" is no longer in your vaults folder, so it was removed from the list.`;
  }
  return `${removedVaults.length} vaults are no longer in your vaults folder, so they were removed from the list.`;
}

// Rescans the vaults location. Vaults deleted or moved out of it disappear from the app.
export async function refreshVaultList(shouldNotifyRemovals = true): Promise<void> {
  const { vaultsRootPath } = vaultStore.getState().appConfig;
  if (!vaultsRootPath) return;

  const previousVaults = vaultStore.getState().vaults;
  const scannedVaults = await scanVaults(vaultsRootPath);
  vaultStore.setState({ vaults: scannedVaults });

  const removedVaults = previousVaults.filter((vault) => !scannedVaults.some((scanned) => scanned.id === vault.id));
  if (shouldNotifyRemovals && removedVaults.length > 0) notify(describeRemovedVaults(removedVaults));

  const { activeVault } = vaultStore.getState();
  if (!activeVault) return;
  const currentEntry = scannedVaults.find((vault) => vault.id === activeVault.id);
  if (!currentEntry) {
    await openFallbackVault();
    return;
  }
  if (currentEntry.rootPath !== activeVault.rootPath) await openVault(currentEntry, activePageRelativePath());
  else if (currentEntry.name !== activeVault.name) vaultStore.setState({ activeVault: currentEntry });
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
  } catch (error) {
    notifyError(error, `Could not open "${vaultEntry.name}".`);
  }
}

export async function refreshPages(): Promise<VaultFileEntry[]> {
  const pages = await listSortedPages(requireActiveVault().rootPath);
  vaultStore.setState({ pages });
  return pages;
}

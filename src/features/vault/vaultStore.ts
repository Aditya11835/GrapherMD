// Store of vault state (status, config, vaults, active vault, pages) with React hooks and helpers
// that require an active vault or vaults location.

import { useSyncExternalStore } from 'react';
import { platformShell } from '../../adapters';
import { createEmptyAppConfig, type AppConfig, type VaultRegistryEntry } from '../../core/appConfig';
import { createStore } from '../../core/createStore';
import { activeTab } from '../document';
import { isSamePath } from '../../core/paths';
import type { ActiveVault, VaultLoadStatus, VaultPage, VaultState } from './types';

export const vaultStore = createStore<VaultState>({
  status: 'loading',
  appConfig: createEmptyAppConfig(),
  vaults: [],
  activeVault: null,
  pages: [],
  pagesByVaultId: {},
});

export function requireActiveVault(): ActiveVault {
  const { activeVault } = vaultStore.getState();
  if (!activeVault) throw new Error('Open a vault first.');
  return activeVault;
}

export function requireVaultsRootPath(): string {
  const { vaultsRootPath } = vaultStore.getState().appConfig;
  if (!vaultsRootPath) throw new Error('Choose a vaults location first.');
  return vaultsRootPath;
}

export async function updateAppConfig(applyUpdate: (current: AppConfig) => AppConfig): Promise<void> {
  const nextConfig = applyUpdate(vaultStore.getState().appConfig);
  await platformShell.writeAppConfig(nextConfig);
  vaultStore.setState({ appConfig: nextConfig });
}

const selectStatus = () => vaultStore.getState().status;
const selectActiveVault = () => vaultStore.getState().activeVault;
const selectPages = () => vaultStore.getState().pages;
const selectVaults = () => vaultStore.getState().vaults;
const selectPagesByVaultId = () => vaultStore.getState().pagesByVaultId;
const selectVaultsRootPath = () => vaultStore.getState().appConfig.vaultsRootPath;

export function useVaultStatus(): VaultLoadStatus {
  return useSyncExternalStore(vaultStore.subscribe, selectStatus);
}

export function useActiveVault(): ActiveVault | null {
  return useSyncExternalStore(vaultStore.subscribe, selectActiveVault);
}

export function useVaultPages(): VaultPage[] {
  return useSyncExternalStore(vaultStore.subscribe, selectPages);
}

export function useRegisteredVaults(): VaultRegistryEntry[] {
  return useSyncExternalStore(vaultStore.subscribe, selectVaults);
}

export function usePagesByVaultId(): Readonly<Record<string, VaultPage[]>> {
  return useSyncExternalStore(vaultStore.subscribe, selectPagesByVaultId);
}

export function useVaultsRootPath(): string | null {
  return useSyncExternalStore(vaultStore.subscribe, selectVaultsRootPath);
}

export function activePageRelativePath(): string | null {
  const openFilePath = activeTab()?.filePath;
  if (!openFilePath) return null;
  return vaultStore.getState().pages.find((page) => isSamePath(page.path, openFilePath))?.relativePath ?? null;
}

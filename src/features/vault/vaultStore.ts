import { useSyncExternalStore } from 'react';
import { platformShell, type VaultFileEntry } from '../../adapters';
import { createEmptyAppConfig, type AppConfig, type VaultRegistryEntry } from '../../core/appConfig';
import { createStore } from '../../core/createStore';
import { documentStore } from '../document';
import type { ActiveVault, VaultLoadStatus, VaultState } from './types';

export const vaultStore = createStore<VaultState>({
  status: 'loading',
  appConfig: createEmptyAppConfig(),
  vaults: [],
  activeVault: null,
  pages: [],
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
const selectVaultsRootPath = () => vaultStore.getState().appConfig.vaultsRootPath;

export function useVaultStatus(): VaultLoadStatus {
  return useSyncExternalStore(vaultStore.subscribe, selectStatus);
}

export function useActiveVault(): ActiveVault | null {
  return useSyncExternalStore(vaultStore.subscribe, selectActiveVault);
}

export function useVaultPages(): VaultFileEntry[] {
  return useSyncExternalStore(vaultStore.subscribe, selectPages);
}

export function useRegisteredVaults(): VaultRegistryEntry[] {
  return useSyncExternalStore(vaultStore.subscribe, selectVaults);
}

export function useVaultsRootPath(): string | null {
  return useSyncExternalStore(vaultStore.subscribe, selectVaultsRootPath);
}

export function activePageRelativePath(): string | null {
  const { activeFilePath } = documentStore.getState();
  return vaultStore.getState().pages.find((page) => page.path === activeFilePath)?.relativePath ?? null;
}

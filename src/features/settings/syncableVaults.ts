// Lists the vaults the Sync settings can choose from: every vault on this device and every vault in
// the Drive sync folder, noting where each one is. Read again when the window is focused or on request.

import { useCallback, useEffect, useState } from 'react';
import { platformShell } from '../../adapters';
import { lookUpSyncFolder, useCloudAccount } from '../sync';
import { readVaultNames } from '../vault';

export interface SyncableVault {
  name: string;
  isOnDevice: boolean;
  isInDrive: boolean;
}

const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

async function readSyncableVaults(isSignedIn: boolean): Promise<SyncableVault[]> {
  const { vaultsRootPath } = await platformShell.readAppConfig();
  const localNames = vaultsRootPath ? await readVaultNames(vaultsRootPath) : [];
  const remoteNames = isSignedIn ? ((await lookUpSyncFolder())?.vaultNames ?? []) : [];
  const allNames = [...new Set([...localNames, ...remoteNames])].sort(nameCollator.compare);
  return allNames.map((name) => ({ name, isOnDevice: localNames.includes(name), isInDrive: remoteNames.includes(name) }));
}

export function useSyncableVaults(): { vaults: SyncableVault[] | null; reloadVaults: () => void } {
  const isSignedIn = Boolean(useCloudAccount());
  const [vaults, setVaults] = useState<SyncableVault[] | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  useEffect(() => {
    let isCurrent = true;
    const readVaults = () => void readSyncableVaults(isSignedIn).then((found) => isCurrent && setVaults(found));
    readVaults();
    // Vaults added in the workspace show up when this window is focused again.
    window.addEventListener('focus', readVaults);
    return () => {
      isCurrent = false;
      window.removeEventListener('focus', readVaults);
    };
  }, [isSignedIn, reloadCount]);
  const reloadVaults = useCallback(() => setReloadCount((count) => count + 1), []);
  return { vaults, reloadVaults };
}

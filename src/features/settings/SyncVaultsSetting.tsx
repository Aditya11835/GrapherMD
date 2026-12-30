// Control for which vaults sync: every vault on this device and every vault in the Drive sync
// folder, each with a checkbox, plus Select all and Deselect all. All are selected by default.

import { useEffect, useState } from 'react';
import { platformShell } from '../../adapters';
import { Button } from '../../components';
import { excludedVaultNames, lookUpSyncFolder, setAllVaultsSelected, setVaultSelected, useCloudAccount } from '../sync';
import { readVaultNames } from '../vault';

interface SyncableVault {
  name: string;
  isOnlyInDrive: boolean;
}

const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

async function readSyncableVaults(isSignedIn: boolean): Promise<SyncableVault[]> {
  const { vaultsRootPath } = await platformShell.readAppConfig();
  const localNames = vaultsRootPath ? await readVaultNames(vaultsRootPath) : [];
  const remoteNames = isSignedIn ? ((await lookUpSyncFolder())?.vaultNames ?? []) : [];
  const allNames = [...new Set([...localNames, ...remoteNames])].sort(nameCollator.compare);
  return allNames.map((name) => ({ name, isOnlyInDrive: !localNames.includes(name) }));
}

function useSyncableVaults(): SyncableVault[] | null {
  const isSignedIn = Boolean(useCloudAccount());
  const [vaults, setVaults] = useState<SyncableVault[] | null>(null);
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
  }, [isSignedIn]);
  return vaults;
}

export function SyncVaultsSetting() {
  const vaults = useSyncableVaults();
  const excludedNames = excludedVaultNames.use();
  if (!vaults) return null;
  if (vaults.length === 0) return <p className="sync-setting__status">No vaults yet.</p>;
  const vaultNames = vaults.map((vault) => vault.name);

  return (
    <div className="sync-vaults">
      <div className="sync-vaults__actions">
        <Button variant="quiet" onClick={() => setAllVaultsSelected(vaultNames, true)}>
          Select all
        </Button>
        <Button variant="quiet" onClick={() => setAllVaultsSelected(vaultNames, false)}>
          Deselect all
        </Button>
      </div>
      <ul className="sync-vaults__list">
        {vaults.map(({ name, isOnlyInDrive }) => (
          <li key={name}>
            <label className="sync-vaults__row">
              <input type="checkbox" checked={!excludedNames.includes(name)} onChange={(event) => setVaultSelected(name, event.currentTarget.checked)} />
              <span className="sync-vaults__name">{name}</span>
              {isOnlyInDrive && <span className="sync-vaults__tag">In Google Drive</span>}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

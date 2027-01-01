// Control for which vaults sync: every vault on this device and every vault in the Drive sync
// folder, each with a checkbox, plus Select all and Deselect all. All are selected by default, and
// the choices reach the user's other devices on their next sync, so each change is confirmed first.
// A vault in Drive can also be deleted from Drive from here.

import { useState } from 'react';
import { Button, IconButton, TrashIcon } from '../../components';
import { deleteVaultFromDrive, isVaultSyncedHere, setVaultsSelected, stoppedVaultNames, vaultChoices } from '../sync';
import { ConfirmVaultSelectionDialog, type VaultSelectionChange } from './ConfirmVaultSelectionDialog';
import { DeleteVaultFromDriveDialog } from './DeleteVaultFromDriveDialog';
import { useSyncableVaults } from './syncableVaults';

interface RemovalStatus {
  message: string;
  hasFailed: boolean;
}

function useVaultRemoval(reloadVaults: () => void) {
  const [vaultAwaitingRemoval, setVaultAwaitingRemoval] = useState<string | null>(null);
  const [removalStatus, setRemovalStatus] = useState<RemovalStatus | null>(null);
  const removeVault = async (vaultName: string) => {
    setVaultAwaitingRemoval(null);
    setRemovalStatus({ message: `Deleting "${vaultName}" from Google Drive...`, hasFailed: false });
    try {
      await deleteVaultFromDrive(vaultName);
      setRemovalStatus({ message: `Deleted "${vaultName}" from Google Drive.`, hasFailed: false });
    } catch (error) {
      const detail = error instanceof Error ? ` ${error.message}` : '';
      setRemovalStatus({ message: `Could not delete "${vaultName}" from Google Drive.${detail}`, hasFailed: true });
    }
    reloadVaults();
  };
  return { vaultAwaitingRemoval, setVaultAwaitingRemoval, removalStatus, removeVault };
}

export function SyncVaultsSetting() {
  const { vaults, reloadVaults } = useSyncableVaults();
  const choices = vaultChoices.use();
  const stoppedNames = stoppedVaultNames.use();
  const [pendingChange, setPendingChange] = useState<VaultSelectionChange | null>(null);
  const removal = useVaultRemoval(reloadVaults);
  if (!vaults) return null;
  if (vaults.length === 0) return <p className="sync-setting__status">No vaults yet.</p>;
  const vaultNames = vaults.map((vault) => vault.name);

  // Only vaults whose checkbox would change are asked about; nothing to change asks nothing.
  const requestChange = (requestedNames: string[], isSelected: boolean) => {
    const changingNames = requestedNames.filter((name) => isVaultSyncedHere(choices, stoppedNames, name) !== isSelected);
    if (changingNames.length > 0) setPendingChange({ vaultNames: changingNames, isSelected });
  };
  const applyChange = ({ vaultNames: changingNames, isSelected }: VaultSelectionChange) => {
    setPendingChange(null);
    setVaultsSelected(changingNames, isSelected);
  };

  return (
    <div className="sync-vaults">
      <div className="sync-vaults__actions">
        <Button variant="quiet" onClick={() => requestChange(vaultNames, true)}>
          Select all
        </Button>
        <Button variant="quiet" onClick={() => requestChange(vaultNames, false)}>
          Deselect all
        </Button>
      </div>
      <ul className="sync-vaults__list">
        {vaults.map(({ name, isOnDevice, isInDrive }) => (
          <li key={name} className="sync-vaults__item">
            <label className="sync-vaults__row">
              <input
                type="checkbox"
                checked={isVaultSyncedHere(choices, stoppedNames, name)}
                onChange={(event) => requestChange([name], event.currentTarget.checked)}
              />
              <span className="sync-vaults__name">{name}</span>
              {!isOnDevice && <span className="sync-vaults__tag">In Google Drive</span>}
            </label>
            {isInDrive && (
              <IconButton label={`Delete ${name} from Google Drive`} onClick={() => removal.setVaultAwaitingRemoval(name)}>
                <TrashIcon />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      {removal.removalStatus && (
        <p className="sync-setting__status" data-kind={removal.removalStatus.hasFailed ? 'failed' : undefined}>
          {removal.removalStatus.message}
        </p>
      )}
      <ConfirmVaultSelectionDialog change={pendingChange} onConfirm={applyChange} onCancel={() => setPendingChange(null)} />
      <DeleteVaultFromDriveDialog
        vaultName={removal.vaultAwaitingRemoval}
        onConfirm={(vaultName) => void removal.removeVault(vaultName)}
        onCancel={() => removal.setVaultAwaitingRemoval(null)}
      />
    </div>
  );
}

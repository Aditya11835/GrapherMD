// Confirmation dialog for moving a whole vault to the Bin. Open tabs from that vault with unsaved
// edits are offered a save first.

import { ConfirmDialog } from '../../components';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { BIN_RETENTION_DAYS } from '../../core/bin';
import { notifyError } from '../notifications';
import { confirmCloseTabs } from '../unsaved-guard';
import { moveVaultToBin, tabIdsInVault } from './moveToBin';

interface DeleteVaultDialogProps {
  vault: VaultRegistryEntry | null;
  onClose: () => void;
}

export function DeleteVaultDialog({ vault, onClose }: DeleteVaultDialogProps) {
  const moveToBin = async () => {
    if (!vault) return;
    onClose();
    // Binning the vault closes its open tabs, so their unsaved edits are offered a save first.
    if (!(await confirmCloseTabs(tabIdsInVault(vault.rootPath)))) return;
    try {
      await moveVaultToBin(vault.id);
    } catch (error) {
      notifyError(error, `Could not move "${vault.name}" to the Bin.`);
    }
  };

  return (
    <ConfirmDialog
      isOpen={vault !== null}
      title={`Move "${vault?.name ?? ''}" to the Bin?`}
      description={`The vault folder and all of its pages move to the Bin. You can restore it for ${BIN_RETENTION_DAYS} days, then it is deleted from your disk.`}
      confirmLabel="Move to Bin"
      isDestructive
      onConfirm={moveToBin}
      onCancel={onClose}
    />
  );
}

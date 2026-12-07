import { ConfirmDialog } from '../../components';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { BIN_RETENTION_DAYS } from '../../core/bin';
import { notifyError } from '../notifications';
import { runGuarded } from '../unsaved-guard';
import { vaultStore } from '../vault';
import { moveVaultToBin } from './moveToBin';

interface DeleteVaultDialogProps {
  vault: VaultRegistryEntry | null;
  onClose: () => void;
}

export function DeleteVaultDialog({ vault, onClose }: DeleteVaultDialogProps) {
  const moveToBin = async () => {
    if (!vault) return;
    onClose();
    const moveVault = async () => {
      try {
        await moveVaultToBin(vault.id);
      } catch (error) {
        notifyError(error, `Could not move "${vault.name}" to the Bin.`);
      }
    };
    // Binning the open vault closes its open page, so unsaved edits are offered a save first.
    if (vaultStore.getState().activeVault?.id === vault.id) await runGuarded(moveVault);
    else await moveVault();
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

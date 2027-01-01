// Asks before deleting a vault from Google Drive, saying what happens to Drive's copy, to syncing on
// every device, and to the copies already on devices.

import { ConfirmDialog } from '../../components';

interface DeleteVaultFromDriveDialogProps {
  vaultName: string | null;
  onConfirm: (vaultName: string) => void;
  onCancel: () => void;
}

export function DeleteVaultFromDriveDialog({ vaultName, onConfirm, onCancel }: DeleteVaultFromDriveDialogProps) {
  return (
    <ConfirmDialog
      isOpen={vaultName !== null}
      title={`Delete "${vaultName ?? ''}" from Google Drive?`}
      description="Its folder moves to your Google Drive trash, where Google deletes it for good after 30 days, and it stops syncing on all your devices. Copies already on your devices are not deleted. Selecting it again later uploads it again from a device that has it."
      confirmLabel="Delete from Drive"
      isDestructive
      onConfirm={() => vaultName !== null && onConfirm(vaultName)}
      onCancel={onCancel}
    />
  );
}

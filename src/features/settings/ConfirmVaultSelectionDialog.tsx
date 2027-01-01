// Asks before changing which vaults sync, since the choice applies to every device signed in to the
// same Google account, not just this one.

import { ConfirmDialog } from '../../components';

export interface VaultSelectionChange {
  vaultNames: string[];
  isSelected: boolean;
}

interface ConfirmVaultSelectionDialogProps {
  change: VaultSelectionChange | null;
  onConfirm: (change: VaultSelectionChange) => void;
  onCancel: () => void;
}

function subjectOf(vaultNames: string[]): string {
  return vaultNames.length === 1 ? `"${vaultNames[0] ?? ''}"` : `${vaultNames.length} vaults`;
}

function dialogTextFor({ vaultNames, isSelected }: VaultSelectionChange) {
  const subject = subjectOf(vaultNames);
  if (isSelected) {
    return {
      title: `Sync ${subject} on all your devices?`,
      description: `${subject} will upload to Google Drive from this device, and every device signed in to this account will download and sync ${vaultNames.length === 1 ? 'it' : 'them'} on its next sync.`,
      confirmLabel: 'Sync',
    };
  }
  return {
    title: `Stop syncing ${subject} on all your devices?`,
    description: `Changes to ${subject} will stop syncing on every device signed in to this account. Nothing is deleted: the copies in Google Drive and on each device stay, and you can select ${vaultNames.length === 1 ? 'it' : 'them'} again at any time.`,
    confirmLabel: 'Stop syncing',
  };
}

export function ConfirmVaultSelectionDialog({ change, onConfirm, onCancel }: ConfirmVaultSelectionDialogProps) {
  const dialogText = change ? dialogTextFor(change) : { title: '', description: '', confirmLabel: '' };
  return (
    <ConfirmDialog
      isOpen={change !== null}
      title={dialogText.title}
      description={dialogText.description}
      confirmLabel={dialogText.confirmLabel}
      onConfirm={() => change && onConfirm(change)}
      onCancel={onCancel}
    />
  );
}

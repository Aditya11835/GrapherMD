// Deletes a vault's folder from Google Drive and stops it syncing on every device, from any window.
// The workspace sees the new vault choices through the shared stored value and leaves the vault out.

import { cloudAccount } from '../../adapters';
import { removeVaultFromDrive } from '../../sync';
import { applySyncedVaultChoices, vaultChoices } from './syncPreferences';

export async function deleteVaultFromDrive(vaultName: string): Promise<void> {
  const deviceName = await cloudAccount.getDeviceName();
  const choices = await removeVaultFromDrive({ cloud: cloudAccount, deviceName }, vaultName, vaultChoices.get(), Date.now());
  applySyncedVaultChoices(choices);
}

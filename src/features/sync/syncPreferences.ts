// Sync settings: how often auto-sync runs on this device; which vaults sync, shared with every device
// through Drive (new vaults sync by default); and, for this device only, the vaults it has synced
// before and the vaults deleted here, which stop syncing here but stay in Drive.

import { readStringArray } from '../../core/guards';
import { areVaultChoicesEqual, isVaultSelected, mergeVaultChoices, parseVaultChoices, type VaultChoice, type VaultChoices } from '../../sync';
import { createStoredValue, parseJson } from './storedValue';

export type SyncFrequency = 'manual' | 'hourly' | 'every-6-hours' | 'every-12-hours' | 'daily';

const HOUR_MS = 60 * 60 * 1000;
export const SYNC_INTERVAL_MS: Readonly<Record<Exclude<SyncFrequency, 'manual'>, number>> = {
  hourly: HOUR_MS,
  'every-6-hours': 6 * HOUR_MS,
  'every-12-hours': 12 * HOUR_MS,
  daily: 24 * HOUR_MS,
};
const SYNC_FREQUENCIES: readonly SyncFrequency[] = ['manual', 'hourly', 'every-6-hours', 'every-12-hours', 'daily'];
const DEFAULT_FREQUENCY: SyncFrequency = 'hourly';

const parseFrequency = (storedText: string | null): SyncFrequency => SYNC_FREQUENCIES.find((frequency) => frequency === parseJson(storedText)) ?? DEFAULT_FREQUENCY;
const parseNames = (storedText: string | null): string[] => readStringArray(parseJson(storedText));

export const syncFrequency = createStoredValue('sync-frequency', parseFrequency);
export const vaultChoices = createStoredValue('sync-vault-choices', (storedText) => parseVaultChoices(parseJson(storedText)));
// Before vault choices were shared, this key held every vault left out on this device. Those stay
// left out here only, as if deleted on this device.
export const stoppedVaultNames = createStoredValue('sync-excluded-vaults', parseNames);
export const knownVaultNames = createStoredValue('sync-known-vaults', parseNames);

let isApplyingSyncedChoices = false;

export function isVaultSyncedHere(choices: VaultChoices, stoppedNames: string[], vaultName: string): boolean {
  return isVaultSelected(choices, vaultName) && !stoppedNames.includes(vaultName);
}

// Selecting a vault again also forgets that it was synced or deleted here, so a vault deleted on this
// device downloads again instead of being skipped.
export function setVaultsSelected(vaultNames: string[], isSelected: boolean): void {
  const choice: VaultChoice = { isSelected, changedAt: Date.now() };
  vaultChoices.set({ ...vaultChoices.get(), ...Object.fromEntries(vaultNames.map((vaultName) => [vaultName, choice])) });
  if (!isSelected) return;
  stoppedVaultNames.set(stoppedVaultNames.get().filter((name) => !vaultNames.includes(name)));
  knownVaultNames.set(knownVaultNames.get().filter((name) => !vaultNames.includes(name)));
}

// Merged again with the current choices, so a choice made here during the sync is not lost.
export function applySyncedVaultChoices(syncedChoices: VaultChoices): void {
  const mergedChoices = mergeVaultChoices(vaultChoices.get(), syncedChoices);
  if (areVaultChoicesEqual(mergedChoices, vaultChoices.get())) return;
  isApplyingSyncedChoices = true;
  try {
    vaultChoices.set(mergedChoices);
  } finally {
    isApplyingSyncedChoices = false;
  }
}

// Changes made on this device (in any window), not the ones a sync brought from other devices.
export function onVaultChoicesChangedHere(listener: () => void): () => void {
  return vaultChoices.subscribe(() => {
    if (!isApplyingSyncedChoices) listener();
  });
}

export function isAutomaticSync(frequency: SyncFrequency): frequency is Exclude<SyncFrequency, 'manual'> {
  return frequency !== 'manual';
}

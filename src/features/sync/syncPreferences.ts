// Sync settings for this device: how often auto-sync runs, which vaults are left out (so new vaults
// are synced by default), and which vaults this device has synced before.

import { readStringArray } from '../../core/guards';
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
export const excludedVaultNames = createStoredValue('sync-excluded-vaults', parseNames);
export const knownVaultNames = createStoredValue('sync-known-vaults', parseNames);

// Selecting a vault again also forgets that it was synced, so a vault deleted on this device
// downloads again instead of being skipped as deleted.
export function setVaultSelected(vaultName: string, isSelected: boolean): void {
  const excludedNames = excludedVaultNames.get().filter((name) => name !== vaultName);
  excludedVaultNames.set(isSelected ? excludedNames : [...excludedNames, vaultName]);
  if (isSelected) knownVaultNames.set(knownVaultNames.get().filter((name) => name !== vaultName));
}

export function setAllVaultsSelected(vaultNames: string[], isSelected: boolean): void {
  excludedVaultNames.set(isSelected ? [] : vaultNames);
  if (isSelected) knownVaultNames.set(knownVaultNames.get().filter((name) => !vaultNames.includes(name)));
}

export function isAutomaticSync(frequency: SyncFrequency): frequency is Exclude<SyncFrequency, 'manual'> {
  return frequency !== 'manual';
}

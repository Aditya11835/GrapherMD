// Data model of the Bin: vault and page items, the manifest file, retention period, and pure helpers
// for Bin paths and expiry. Shared by the renderer Bin feature and its maintenance tasks.

import { isNonEmptyString, isRecord, readStringArray } from './guards';
import { parsePageTitles } from './pageTitles';
import { joinPath } from './paths';

export const BIN_RETENTION_DAYS = 7;
export const BIN_FOLDER_NAME = '.bin';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface BinItemBase {
  id: string;
  title: string;
  deletedAt: string;
  vaultId: string;
}

export interface VaultBinItem extends BinItemBase {
  kind: 'vault';
  folderName: string;
}

export interface PageBinItem extends BinItemBase {
  kind: 'page';
  vaultName: string;
  originalRelativePaths: string[];
  // Titles of the page and its sub-pages, keyed by their original vault-relative paths.
  titles: Record<string, string>;
  // Titles of the parent pages at deletion time, shown in the Bin so same-titled pages can be told apart.
  parentTitles: string[];
}

export type BinItem = VaultBinItem | PageBinItem;

export interface BinManifest {
  version: 1;
  items: BinItem[];
}

export function binDirectory(vaultsRootPath: string): string {
  return joinPath(vaultsRootPath, BIN_FOLDER_NAME);
}

export function binManifestPath(vaultsRootPath: string): string {
  return joinPath(binDirectory(vaultsRootPath), 'manifest.json');
}

export function binItemDirectory(vaultsRootPath: string, itemId: string): string {
  return joinPath(binDirectory(vaultsRootPath), itemId);
}

export function daysUntilPurge(deletedAt: string, now: Date): number {
  const elapsedDays = (now.getTime() - new Date(deletedAt).getTime()) / MS_PER_DAY;
  return Math.max(0, Math.ceil(BIN_RETENTION_DAYS - elapsedDays));
}

export function isBinItemExpired(deletedAt: string, now: Date): boolean {
  const deletedAtMs = new Date(deletedAt).getTime();
  if (Number.isNaN(deletedAtMs)) return true;
  return now.getTime() - deletedAtMs >= BIN_RETENTION_DAYS * MS_PER_DAY;
}

function parseBinItem(value: unknown): BinItem | null {
  if (!isRecord(value)) return null;
  const { id, title, deletedAt, vaultId } = value;
  if (!isNonEmptyString(id) || typeof title !== 'string') return null;
  if (!isNonEmptyString(deletedAt) || !isNonEmptyString(vaultId)) return null;

  if (value.kind === 'vault' && isNonEmptyString(value.folderName)) {
    return { kind: 'vault', id, title, deletedAt, vaultId, folderName: value.folderName };
  }
  const originalRelativePaths = readStringArray(value.originalRelativePaths);
  if (value.kind !== 'page' || originalRelativePaths.length === 0) return null;
  const vaultName = typeof value.vaultName === 'string' ? value.vaultName : '';
  const titles = { ...parsePageTitles({ titles: value.titles }) };
  const parentTitles = readStringArray(value.parentTitles);
  return { kind: 'page', id, title, deletedAt, vaultId, vaultName, originalRelativePaths, titles, parentTitles };
}

export function parseBinManifest(value: unknown): BinManifest {
  if (!isRecord(value) || !Array.isArray(value.items)) return { version: 1, items: [] };
  const items = value.items.map(parseBinItem).filter((item): item is BinItem => item !== null);
  return { version: 1, items };
}

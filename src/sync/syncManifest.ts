// The sync manifest, .vault/sync-manifest.json in each vault: the Drive folder the vault syncs with,
// and every file and page title as they were after the last sync on this device. It is how a sync
// tells a change on one side from a change on the other. It is never uploaded.

import type { FileSystemAdapter } from '../adapters';
import { readJsonFile, writeJsonFile } from '../adapters/jsonFiles';
import { isNonEmptyString, isRecord } from '../core/guards';
import { parsePageTitles, serializePageTitles, type PageTitles } from '../core/pageTitles';
import { joinPath } from '../core/paths';
import { VAULT_METADATA_DIR } from '../core/vaultMetadata';
import type { SyncedFileState } from './syncPlan';

const MANIFEST_FILE = 'sync-manifest.json';

// Size and change time let an unchanged file skip hashing on the next sync.
export interface SyncedFileRecord extends SyncedFileState {
  size: number;
  modifiedAt: number;
}

export interface SyncManifest {
  vaultFolderId: string | null;
  files: Record<string, SyncedFileRecord>;
  titles: PageTitles;
}

export function createEmptyManifest(vaultFolderId: string | null): SyncManifest {
  return { vaultFolderId, files: {}, titles: {} };
}

function parseFileRecord(value: unknown): SyncedFileRecord | null {
  if (!isRecord(value)) return null;
  const { md5, remoteId, size, modifiedAt } = value;
  if (!isNonEmptyString(md5) || !isNonEmptyString(remoteId) || typeof size !== 'number' || typeof modifiedAt !== 'number') return null;
  return { md5, remoteId, size, modifiedAt };
}

export function parseSyncManifest(value: unknown): SyncManifest {
  if (!isRecord(value) || value.version !== 1) return createEmptyManifest(null);
  const files: Record<string, SyncedFileRecord> = {};
  for (const [relativePath, rawRecord] of Object.entries(isRecord(value.files) ? value.files : {})) {
    const record = parseFileRecord(rawRecord);
    if (record) files[relativePath] = record;
  }
  return { vaultFolderId: isNonEmptyString(value.vaultFolderId) ? value.vaultFolderId : null, files, titles: parsePageTitles(value.titles) };
}

const manifestPath = (vaultRootPath: string) => joinPath(vaultRootPath, VAULT_METADATA_DIR, MANIFEST_FILE);

// A manifest made against another Drive folder (the old one was deleted, or the vault was paired with
// a new one) says nothing about the current folder, so the next sync merges as if for the first time.
// Otherwise a deleted Drive folder would read as "every file was deleted remotely".
export async function readSyncManifest(fileSystem: FileSystemAdapter, vaultRootPath: string, vaultFolderId: string): Promise<SyncManifest> {
  const manifest = parseSyncManifest(await readJsonFile(fileSystem, manifestPath(vaultRootPath)));
  return manifest.vaultFolderId === vaultFolderId ? manifest : createEmptyManifest(vaultFolderId);
}

export async function writeSyncManifest(fileSystem: FileSystemAdapter, vaultRootPath: string, manifest: SyncManifest): Promise<void> {
  const { vaultFolderId, files, titles } = manifest;
  await writeJsonFile(fileSystem, manifestPath(vaultRootPath), { version: 1, vaultFolderId, files, titles: serializePageTitles(titles) });
}

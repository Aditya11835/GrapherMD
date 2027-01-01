// State of one vault's sync while it runs, and the file operations every sync action builds on:
// Drive folders created once even when several uploads need them, local writes recorded so open
// tabs can reload, and conflict copy names that collide with nothing on either side.

import { conflictCopyName } from '../core/conflictNames';
import { getBaseName, getDirName, joinPath } from '../core/paths';
import { createFolder } from './driveClient';
import type { RemoteVaultTree } from './driveTree';
import type { SyncManifest } from './syncManifest';
import type { LocalVault, SyncContext, VaultSyncResult } from './types';

export interface LocalFileState {
  md5: string;
  size: number;
  modifiedAt: number;
}

export interface VaultRun {
  context: SyncContext;
  vault: LocalVault;
  tree: RemoteVaultTree;
  manifest: SyncManifest;
  local: Map<string, LocalFileState>;
  // Paths taken on either side, so a conflict copy never overwrites anything.
  takenPaths: Set<string>;
  // Files written by this sync, whose size and change time are read again at the end.
  restatPaths: Set<string>;
  binPaths: string[];
  // Folders this sync moved or binned files out of; emptied ones are removed at the end.
  vacatedFolders: Set<string>;
  folderCreations: Map<string, Promise<string>>;
  result: VaultSyncResult;
}

export function createVaultRun(context: SyncContext, vault: LocalVault, tree: RemoteVaultTree, manifest: SyncManifest, local: Map<string, LocalFileState>): VaultRun {
  return {
    context,
    vault,
    tree,
    manifest,
    local,
    takenPaths: new Set([...local.keys(), ...tree.files.keys()]),
    restatPaths: new Set(),
    binPaths: [],
    vacatedFolders: new Set(),
    folderCreations: new Map(),
    result: { vaultName: vault.name, writtenPaths: [], movedPaths: [], conflictCopyPaths: [], uploadedCount: 0, downloadedCount: 0, deletedCount: 0 },
  };
}

export function absolutePathOf(run: VaultRun, relativePath: string): string {
  return joinPath(run.vault.rootPath, relativePath);
}

export function ensureRemoteFolder(run: VaultRun, folderPath: string): Promise<string> {
  const existingId = run.tree.folderIds.get(folderPath);
  if (existingId) return Promise.resolve(existingId);
  const pending = run.folderCreations.get(folderPath);
  if (pending) return pending;
  const creation = (async () => {
    const parentId = await ensureRemoteFolder(run, getDirName(folderPath));
    const folderId = await createFolder(run.context.cloud, getBaseName(folderPath), parentId);
    run.tree.folderIds.set(folderPath, folderId);
    return folderId;
  })();
  run.folderCreations.set(folderPath, creation);
  return creation;
}

export async function writeLocalFile(run: VaultRun, relativePath: string, bytes: Uint8Array): Promise<void> {
  const filePath = absolutePathOf(run, relativePath);
  const folderPath = getDirName(filePath);
  if (folderPath) await run.context.fileSystem.ensureDirectory(folderPath);
  await run.context.fileSystem.writeBinaryFile(filePath, bytes);
  run.restatPaths.add(relativePath);
  run.result.writtenPaths.push(filePath);
}

export function claimConflictCopyPath(run: VaultRun, relativePath: string, deviceName: string | null): string {
  const folderPath = getDirName(relativePath);
  const inFolder = (fileName: string) => (folderPath ? `${folderPath}/${fileName}` : fileName);
  const copyName = conflictCopyName(getBaseName(relativePath), deviceName ?? 'other device', run.context.now, (candidate) => run.takenPaths.has(inFolder(candidate)));
  const copyPath = inFolder(copyName);
  run.takenPaths.add(copyPath);
  run.result.conflictCopyPaths.push(absolutePathOf(run, copyPath));
  return copyPath;
}

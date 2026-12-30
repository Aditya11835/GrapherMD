// Syncs one vault with its Drive folder: reads both sides (hashing only files whose size or change
// time moved since the last sync), plans and carries out the actions, merges page titles, and saves
// the manifest even when a step fails, so finished work is not redone.

import { joinPath } from '../core/paths';
import type { RemoteVaultTree } from './driveTree';
import { runSyncActions } from './syncActions';
import { readSyncManifest, writeSyncManifest, type SyncedFileRecord } from './syncManifest';
import { planVaultSync, type RemoteFile } from './syncPlan';
import { syncPageTitles } from './titleSync';
import type { LocalVault, SyncContext, VaultSyncResult } from './types';
import { createVaultRun, type LocalFileState, type VaultRun } from './vaultRun';

const PARALLEL_TRANSFERS = 4;

async function runLimited(tasks: (() => Promise<void>)[]): Promise<void> {
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < tasks.length) {
      const task = tasks[nextIndex];
      nextIndex += 1;
      if (task) await task();
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL_TRANSFERS, tasks.length) }, worker));
}

async function readLocalFiles(context: SyncContext, vault: LocalVault, synced: Record<string, SyncedFileRecord>): Promise<Map<string, LocalFileState>> {
  const entries = await context.fileSystem.listSyncFiles(vault.rootPath);
  const local = new Map<string, LocalFileState>();
  await runLimited(
    entries.map((entry) => async () => {
      const record = synced[entry.relativePath];
      const isUnchanged = record !== undefined && record.size === entry.size && record.modifiedAt === entry.modifiedAt;
      const md5 = isUnchanged ? record.md5 : await context.fileSystem.hashFile(joinPath(vault.rootPath, entry.relativePath));
      local.set(entry.relativePath, { md5, size: entry.size, modifiedAt: entry.modifiedAt });
    }),
  );
  return local;
}

// Hidden entries such as .vault are left out on Drive as they are on disk; titles sync separately.
function syncedRemoteFiles(tree: RemoteVaultTree): Map<string, RemoteFile> {
  return new Map([...tree.files].filter(([relativePath]) => !relativePath.split('/').some((segment) => segment.startsWith('.'))));
}

function busyPathsOf(context: SyncContext, vault: LocalVault, relativePaths: Iterable<string>): Set<string> {
  return new Set([...relativePaths].filter((relativePath) => context.isFileBusy(joinPath(vault.rootPath, relativePath))));
}

// Files this sync wrote take their new size and change time, so the next sync does not hash them again.
async function restatWrittenFiles(run: VaultRun): Promise<void> {
  if (run.restatPaths.size === 0) return;
  const entries = await run.context.fileSystem.listSyncFiles(run.vault.rootPath);
  for (const entry of entries) {
    const record = run.manifest.files[entry.relativePath];
    if (record && run.restatPaths.has(entry.relativePath)) run.manifest.files[entry.relativePath] = { ...record, size: entry.size, modifiedAt: entry.modifiedAt };
  }
}

export async function syncVault(context: SyncContext, vault: LocalVault, tree: RemoteVaultTree): Promise<VaultSyncResult> {
  const manifest = await readSyncManifest(context.fileSystem, vault.rootPath, tree.folderId);
  const local = await readLocalFiles(context, vault, manifest.files);
  const run = createVaultRun(context, vault, tree, manifest, local);
  try {
    const actions = planVaultSync({ local: new Map([...local].map(([relativePath, state]) => [relativePath, state.md5])), remote: syncedRemoteFiles(tree), base: manifest.files, busyPaths: busyPathsOf(context, vault, local.keys()) });
    await runSyncActions(run, actions, runLimited);
    await syncPageTitles(run);
  } finally {
    await restatWrittenFiles(run);
    await writeSyncManifest(context.fileSystem, vault.rootPath, manifest);
  }
  return run.result;
}

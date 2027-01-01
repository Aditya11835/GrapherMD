// Carries out the planned sync actions for one vault against Drive and the local disk, and records
// each file's synced state in the manifest as soon as its action succeeds, so a sync interrupted
// halfway resumes cleanly next time. Folders left empty are cleaned up afterwards.

import { getBaseName, getDirName } from '../core/paths';
import { downloadFile, moveFile, trashFile, uploadFile } from './driveClient';
import { removeVacatedLocalFolders, trashEmptyRemoteFolders } from './folderCleanup';
import type { RemoteFile, SyncAction } from './syncPlan';
import { absolutePathOf, claimConflictCopyPath, ensureRemoteFolder, writeLocalFile, type VaultRun } from './vaultRun';

// A file written by this sync gets its real size and change time at the end of the run.
const UNKNOWN_STAT = -1;

async function upload(run: VaultRun, relativePath: string, remoteId: string | null): Promise<void> {
  const { context } = run;
  const localState = run.local.get(relativePath);
  if (!localState) return;
  const bytes = await context.fileSystem.readBinaryFile(absolutePathOf(run, relativePath));
  const target = remoteId
    ? ({ kind: 'existing', fileId: remoteId } as const)
    : ({ kind: 'new', name: relativePath.split('/').pop() ?? relativePath, parentId: await ensureRemoteFolder(run, getDirName(relativePath)) } as const);
  const uploadedId = await uploadFile(context.cloud, target, bytes, context.deviceName);
  run.manifest.files[relativePath] = { md5: localState.md5, remoteId: uploadedId, size: localState.size, modifiedAt: localState.modifiedAt };
  run.result.uploadedCount += 1;
}

async function download(run: VaultRun, relativePath: string, remote: RemoteFile): Promise<void> {
  const bytes = await downloadFile(run.context.cloud, remote.id);
  await writeLocalFile(run, relativePath, bytes);
  run.manifest.files[relativePath] = { md5: remote.md5, remoteId: remote.id, size: UNKNOWN_STAT, modifiedAt: UNKNOWN_STAT };
  run.result.downloadedCount += 1;
}

// Follows a rename from another device. If Drive's copy also changed since, the new content follows.
async function moveLocal(run: VaultRun, fromPath: string, toPath: string, remote: RemoteFile): Promise<void> {
  const files = run.manifest.files;
  const movedState = run.local.get(fromPath);
  await run.context.fileSystem.movePath(absolutePathOf(run, fromPath), absolutePathOf(run, toPath));
  delete files[fromPath];
  run.vacatedFolders.add(getDirName(fromPath));
  run.result.movedPaths.push({ from: absolutePathOf(run, fromPath), to: absolutePathOf(run, toPath) });
  if (!movedState || movedState.md5 !== remote.md5) return download(run, toPath, remote);
  files[toPath] = { md5: remote.md5, remoteId: remote.id, size: movedState.size, modifiedAt: movedState.modifiedAt };
  run.restatPaths.add(toPath);
}

async function moveRemote(run: VaultRun, fromPath: string, toPath: string, remoteId: string): Promise<void> {
  const localState = run.local.get(toPath);
  if (!localState) return;
  const toParentId = await ensureRemoteFolder(run, getDirName(toPath));
  await moveFile(run.context.cloud, remoteId, { name: getBaseName(toPath), fromParentId: run.tree.folderIds.get(getDirName(fromPath)), toParentId });
  delete run.manifest.files[fromPath];
  run.manifest.files[toPath] = { md5: localState.md5, remoteId, size: localState.size, modifiedAt: localState.modifiedAt };
  run.result.uploadedCount += 1;
}

// Saves Drive's version beside the local file and uploads that copy, so both devices end up with it.
async function keepRemoteCopy(run: VaultRun, relativePath: string, remote: RemoteFile): Promise<void> {
  const { context } = run;
  const bytes = await downloadFile(context.cloud, remote.id);
  const copyPath = claimConflictCopyPath(run, relativePath, remote.deviceName);
  await writeLocalFile(run, copyPath, bytes);
  const parentId = await ensureRemoteFolder(run, getDirName(copyPath));
  const copyId = await uploadFile(context.cloud, { kind: 'new', name: copyPath.split('/').pop() ?? copyPath, parentId }, bytes, remote.deviceName ?? context.deviceName);
  run.manifest.files[copyPath] = { md5: remote.md5, remoteId: copyId, size: UNKNOWN_STAT, modifiedAt: UNKNOWN_STAT };
  run.result.downloadedCount += 1;
}

async function runAction(run: VaultRun, action: SyncAction): Promise<void> {
  const files = run.manifest.files;
  switch (action.kind) {
    case 'upload':
      return upload(run, action.path, action.remoteId);
    case 'download':
      return download(run, action.path, action.remote);
    case 'conflict':
      await keepRemoteCopy(run, action.path, action.remote);
      return upload(run, action.path, action.remote.id);
    case 'keep-remote-copy':
      await keepRemoteCopy(run, action.path, action.remote);
      // The open file now counts as based on Drive's version, so once saved it uploads over it
      // instead of making a second copy. Its unknown size forces a fresh hash next time.
      files[action.path] = { md5: action.remote.md5, remoteId: action.remote.id, size: UNKNOWN_STAT, modifiedAt: UNKNOWN_STAT };
      return;
    case 'trash-remote':
      await trashFile(run.context.cloud, action.remoteId);
      delete files[action.path];
      run.result.deletedCount += 1;
      return;
    case 'bin-local':
      run.binPaths.push(action.path);
      run.vacatedFolders.add(getDirName(action.path));
      return;
    case 'move-local':
      return moveLocal(run, action.from, action.to, action.remote);
    case 'move-remote':
      return moveRemote(run, action.from, action.to, action.remoteId);
    case 'record': {
      const localState = run.local.get(action.path);
      files[action.path] = { ...action.state, size: localState?.size ?? UNKNOWN_STAT, modifiedAt: localState?.modifiedAt ?? UNKNOWN_STAT };
      return;
    }
    case 'forget':
      delete files[action.path];
  }
}

// Bin moves run after the rest, together, so the Bin gets them in one update.
export async function runSyncActions(run: VaultRun, actions: SyncAction[], runLimited: (tasks: (() => Promise<void>)[]) => Promise<void>): Promise<void> {
  await runLimited(actions.map((action) => () => runAction(run, action)));
  if (run.binPaths.length > 0) {
    await run.context.moveFilesToBin(run.vault, run.binPaths);
    for (const relativePath of run.binPaths) delete run.manifest.files[relativePath];
    run.result.deletedCount += run.binPaths.length;
  }
  await removeVacatedLocalFolders(run);
  await trashEmptyRemoteFolders(run);
}

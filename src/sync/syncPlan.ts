// Decides what one sync does to each file of a vault, by comparing this device's files, the Drive
// copies, and the state both had after the last sync. Pure, so every case can be tested directly.
// Rules: a change on one side is copied to the other; a deletion on one side is copied unless the
// other side changed the file since (the change wins); a change on both sides is a conflict.

export interface RemoteFile {
  id: string;
  md5: string;
  // Name of the device that last uploaded this version, used in conflict copy names.
  deviceName: string | null;
}

export interface SyncedFileState {
  md5: string;
  remoteId: string;
}

export type SyncAction =
  | { kind: 'upload'; path: string; remoteId: string | null }
  | { kind: 'download'; path: string; remote: RemoteFile }
  // Both sides changed: this device's version stays and is uploaded; Drive's is kept as a copy.
  | { kind: 'conflict'; path: string; remote: RemoteFile }
  // Drive changed a file that is open with unsaved edits: Drive's version is kept as a copy.
  | { kind: 'keep-remote-copy'; path: string; remote: RemoteFile }
  | { kind: 'trash-remote'; path: string; remoteId: string }
  | { kind: 'bin-local'; path: string }
  | { kind: 'record'; path: string; state: SyncedFileState }
  | { kind: 'forget'; path: string };

export interface PlanInput {
  // md5 of each file on this device, by vault-relative path.
  local: ReadonlyMap<string, string>;
  remote: ReadonlyMap<string, RemoteFile>;
  base: Readonly<Record<string, SyncedFileState>>;
  // Files open with edits that are not saved yet.
  busyPaths: ReadonlySet<string>;
}

function planBoth(path: string, localMd5: string, remote: RemoteFile, base: SyncedFileState | undefined, isBusy: boolean): SyncAction | null {
  if (localMd5 === remote.md5) {
    const isRecorded = base?.md5 === localMd5 && base.remoteId === remote.id;
    return isRecorded ? null : { kind: 'record', path, state: { md5: localMd5, remoteId: remote.id } };
  }
  const hasLocalChange = localMd5 !== base?.md5;
  const hasRemoteChange = remote.md5 !== base?.md5;
  if (!hasLocalChange) return isBusy ? { kind: 'keep-remote-copy', path, remote } : { kind: 'download', path, remote };
  if (!hasRemoteChange) return { kind: 'upload', path, remoteId: remote.id };
  return { kind: 'conflict', path, remote };
}

function planLocalOnly(path: string, localMd5: string, base: SyncedFileState | undefined, isBusy: boolean): SyncAction {
  const wasDeletedRemotely = base !== undefined && base.md5 === localMd5 && !isBusy;
  return wasDeletedRemotely ? { kind: 'bin-local', path } : { kind: 'upload', path, remoteId: null };
}

function planRemoteOnly(path: string, remote: RemoteFile, base: SyncedFileState | undefined): SyncAction {
  const wasDeletedLocally = base !== undefined && base.md5 === remote.md5;
  return wasDeletedLocally ? { kind: 'trash-remote', path, remoteId: remote.id } : { kind: 'download', path, remote };
}

function planPath(path: string, input: PlanInput): SyncAction | null {
  const localMd5 = input.local.get(path);
  const remote = input.remote.get(path);
  const base = input.base[path];
  const isBusy = input.busyPaths.has(path);
  if (localMd5 !== undefined && remote) return planBoth(path, localMd5, remote, base, isBusy);
  if (localMd5 !== undefined) return planLocalOnly(path, localMd5, base, isBusy);
  if (remote) return planRemoteOnly(path, remote, base);
  return base ? { kind: 'forget', path } : null;
}

export function planVaultSync(input: PlanInput): SyncAction[] {
  const allPaths = new Set([...input.local.keys(), ...input.remote.keys(), ...Object.keys(input.base)]);
  return [...allPaths]
    .sort()
    .map((path) => planPath(path, input))
    .filter((action): action is SyncAction => action !== null);
}

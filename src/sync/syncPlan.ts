// Decides what one sync does to each file of a vault, by comparing this device's files, the Drive
// copies, and the state both had after the last sync. Pure, so every case can be tested directly.
// Rules: a change on one side is copied to the other; a deletion on one side is copied unless the
// other side changed the file since (the change wins); a change on both sides is a conflict; and a
// file that disappeared from one path while the same file appeared at another was moved or renamed.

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
  // A page renamed or moved on another device: the local file follows it instead of going to the Bin.
  | { kind: 'move-local'; from: string; to: string; remote: RemoteFile }
  // A page renamed or moved on this device: Drive's file is renamed in place, keeping its history.
  | { kind: 'move-remote'; from: string; to: string; remoteId: string }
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

type BinLocal = Extract<SyncAction, { kind: 'bin-local' }>;
type Download = Extract<SyncAction, { kind: 'download' }>;
type TrashRemote = Extract<SyncAction, { kind: 'trash-remote' }>;
type Upload = Extract<SyncAction, { kind: 'upload' }>;

function groupBy<Item>(items: readonly Item[], keyOf: (item: Item) => string | undefined): Map<string, Item[]> {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (key !== undefined) groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

// Pairs sources with targets sharing a key, but only where the key picks exactly one of each:
// two identical empty pages must never be mistaken for one page that moved.
function pairUniquely<Source, Target>(sources: readonly Source[], targets: readonly Target[], sourceKey: (source: Source) => string | undefined, targetKey: (target: Target) => string | undefined): [Source, Target][] {
  const targetGroups = groupBy(targets, targetKey);
  const pairs: [Source, Target][] = [];
  for (const [key, group] of groupBy(sources, sourceKey)) {
    const matches = targetGroups.get(key);
    if (group.length === 1 && matches?.length === 1) pairs.push([group[0], matches[0]]);
  }
  return pairs;
}

// Another device renamed a file: it vanished from Drive at one path and appeared at another. The
// same Drive file ID proves it (renames made with move-remote); otherwise identical content does.
function remoteMoves(actions: readonly SyncAction[], input: PlanInput): [BinLocal, Download][] {
  const binned = actions.filter((action): action is BinLocal => action.kind === 'bin-local');
  const arrived = actions.filter((action): action is Download => action.kind === 'download' && !input.local.has(action.path) && !input.base[action.path]);
  const byId = pairUniquely(binned, arrived, (action) => input.base[action.path]?.remoteId, (action) => action.remote.id);
  const pairedIds = new Set(byId.flat());
  const byContent = pairUniquely(
    binned.filter((action) => !pairedIds.has(action)),
    arrived.filter((action) => !pairedIds.has(action)),
    (action) => input.base[action.path]?.md5,
    (action) => action.remote.md5,
  );
  return [...byId, ...byContent];
}

// This device renamed a file: it vanished locally at one path and appeared, unchanged, at another.
function localMoves(actions: readonly SyncAction[], input: PlanInput): [TrashRemote, Upload][] {
  const vanished = actions.filter((action): action is TrashRemote => action.kind === 'trash-remote');
  const appeared = actions.filter((action): action is Upload => action.kind === 'upload' && action.remoteId === null && !input.base[action.path]);
  return pairUniquely(vanished, appeared, (action) => input.base[action.path]?.md5, (action) => input.local.get(action.path));
}

function withMoves(actions: SyncAction[], input: PlanInput): SyncAction[] {
  const remotePairs = remoteMoves(actions, input);
  const localPairs = localMoves(actions, input);
  const replaced = new Set<SyncAction>([...remotePairs.flat(), ...localPairs.flat()]);
  return [
    ...actions.filter((action) => !replaced.has(action)),
    ...remotePairs.map(([binned, arrived]): SyncAction => ({ kind: 'move-local', from: binned.path, to: arrived.path, remote: arrived.remote })),
    ...localPairs.map(([vanished, appeared]): SyncAction => ({ kind: 'move-remote', from: vanished.path, to: appeared.path, remoteId: vanished.remoteId })),
  ];
}

export function planVaultSync(input: PlanInput): SyncAction[] {
  const allPaths = new Set([...input.local.keys(), ...input.remote.keys(), ...Object.keys(input.base)]);
  const actions = [...allPaths]
    .sort()
    .map((path) => planPath(path, input))
    .filter((action): action is SyncAction => action !== null);
  return withMoves(actions, input);
}

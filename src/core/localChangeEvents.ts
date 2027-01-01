// Signals that the user changed the vault on purpose (a manual save, a vault switch, a Bin move, an
// attachment added or removed), so sync can send the change soon. Lives in core so features below
// sync in the import graph can raise it without importing sync.

type LocalChangeListener = () => void;

const localChangeListeners = new Set<LocalChangeListener>();

export function onLocalChangeToSync(listener: LocalChangeListener): () => void {
  localChangeListeners.add(listener);
  return () => localChangeListeners.delete(listener);
}

export function emitLocalChangeToSync(): void {
  for (const listener of localChangeListeners) listener();
}

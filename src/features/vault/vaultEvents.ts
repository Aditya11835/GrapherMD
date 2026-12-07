// Events other features can follow without the vault feature importing them: pages moved or
// renamed, and vault content changed (Bin moves and restores).

export interface PathMove {
  fromPath: string;
  toPath: string;
}

export interface PathsMovedEvent {
  moves: PathMove[];
  retitled?: { filePath: string; previousTitle: string; nextTitle: string };
}

type PathsMovedListener = (event: PathsMovedEvent) => Promise<void>;
type ContentChangedListener = () => Promise<void>;

const pathsMovedListeners = new Set<PathsMovedListener>();
const contentChangedListeners = new Set<ContentChangedListener>();

// Lets features that depend on the vault (links, backlinks) react to moves without the vault importing them.
export function onPathsMoved(listener: PathsMovedListener): () => void {
  pathsMovedListeners.add(listener);
  return () => pathsMovedListeners.delete(listener);
}

export function onVaultContentChanged(listener: ContentChangedListener): () => void {
  contentChangedListeners.add(listener);
  return () => contentChangedListeners.delete(listener);
}

export async function emitPathsMoved(event: PathsMovedEvent): Promise<void> {
  for (const listener of pathsMovedListeners) await listener(event);
}

export async function emitVaultContentChanged(): Promise<void> {
  for (const listener of contentChangedListeners) await listener();
}

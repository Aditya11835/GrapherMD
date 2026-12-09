// Announces each file the editor writes, so other features can react to saves without the editor
// knowing about them (the sidebar's sort by last edit, for one).

type FileSavedListener = (filePath: string) => void;

const fileSavedListeners = new Set<FileSavedListener>();

export function onFileSaved(listener: FileSavedListener): () => void {
  fileSavedListeners.add(listener);
  return () => fileSavedListeners.delete(listener);
}

export function emitFileSaved(filePath: string): void {
  for (const listener of fileSavedListeners) listener(filePath);
}

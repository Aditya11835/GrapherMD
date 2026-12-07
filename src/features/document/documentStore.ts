import { useSyncExternalStore } from 'react';
import { platformShell } from '../../adapters';
import { createStore } from '../../core/createStore';

interface DocumentSessionState {
  activeFilePath: string | null;
  // Changes only when a different document opens. A rename or move of the open page keeps the
  // session, so the editor keeps its content, undo history, and unsaved changes.
  sessionId: number;
  hasUnsavedChanges: boolean;
}

export const documentStore = createStore<DocumentSessionState>({
  activeFilePath: null,
  sessionId: 0,
  hasUnsavedChanges: false,
});

export function setHasUnsavedChanges(hasUnsavedChanges: boolean): void {
  if (documentStore.getState().hasUnsavedChanges === hasUnsavedChanges) return;
  documentStore.setState({ hasUnsavedChanges });
  platformShell.setDirtyState(hasUnsavedChanges);
}

// Opens a different document (or none). Re-selecting the open document changes nothing.
export function setActiveFilePath(activeFilePath: string | null): void {
  const currentState = documentStore.getState();
  if (currentState.activeFilePath === activeFilePath) return;
  setHasUnsavedChanges(false);
  documentStore.setState({ activeFilePath, sessionId: currentState.sessionId + 1 });
}

// The open document's file moved or was renamed; the editing session carries on at the new path.
export function moveActiveFilePath(activeFilePath: string): void {
  documentStore.setState({ activeFilePath });
}

// Starts a fresh session for the same file, e.g. after reloading it from disk.
export function reopenActiveDocument(): void {
  setHasUnsavedChanges(false);
  documentStore.setState((state) => ({ sessionId: state.sessionId + 1 }));
}

const selectActiveFilePath = () => documentStore.getState().activeFilePath;
const selectSessionId = () => documentStore.getState().sessionId;
const selectHasUnsavedChanges = () => documentStore.getState().hasUnsavedChanges;

export function useActiveFilePath(): string | null {
  return useSyncExternalStore(documentStore.subscribe, selectActiveFilePath);
}

export function useDocumentSessionId(): number {
  return useSyncExternalStore(documentStore.subscribe, selectSessionId);
}

export function useHasUnsavedChanges(): boolean {
  return useSyncExternalStore(documentStore.subscribe, selectHasUnsavedChanges);
}

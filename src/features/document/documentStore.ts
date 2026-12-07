import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';

interface DocumentSessionState {
  activeFilePath: string | null;
}

export const documentStore = createStore<DocumentSessionState>({ activeFilePath: null });

export function setActiveFilePath(activeFilePath: string | null): void {
  documentStore.setState({ activeFilePath });
}

const selectActiveFilePath = () => documentStore.getState().activeFilePath;

export function useActiveFilePath(): string | null {
  return useSyncExternalStore(documentStore.subscribe, selectActiveFilePath);
}

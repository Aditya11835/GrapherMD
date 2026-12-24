// The autosave setting: whether pages save themselves after a pause in typing. On by default.
// Stored in localStorage, so the settings window's change reaches the workspace through the
// storage event.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';

const AUTOSAVE_STORAGE_KEY = 'autosave-enabled';

const parseAutosaveEnabled = (storedValue: string | null) => storedValue !== 'false';

const autosavePreferenceStore = createStore<{ isEnabled: boolean }>({
  isEnabled: parseAutosaveEnabled(localStorage.getItem(AUTOSAVE_STORAGE_KEY)),
});

export function isAutosaveEnabled(): boolean {
  return autosavePreferenceStore.getState().isEnabled;
}

export function setAutosaveEnabled(isEnabled: boolean): void {
  localStorage.setItem(AUTOSAVE_STORAGE_KEY, String(isEnabled));
  autosavePreferenceStore.setState({ isEnabled });
}

export function onAutosavePreferenceChange(listener: () => void): () => void {
  return autosavePreferenceStore.subscribe(listener);
}

window.addEventListener('storage', (event) => {
  if (event.key === AUTOSAVE_STORAGE_KEY) autosavePreferenceStore.setState({ isEnabled: parseAutosaveEnabled(event.newValue) });
});

export function useAutosaveEnabled(): boolean {
  return useSyncExternalStore(autosavePreferenceStore.subscribe, isAutosaveEnabled);
}

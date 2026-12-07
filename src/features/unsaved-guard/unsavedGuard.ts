import { useEffect, useSyncExternalStore } from 'react';
import { platformShell } from '../../adapters';
import { createStore } from '../../core/createStore';
import { documentStore, setHasUnsavedChanges } from '../document';
import { saveActiveDocument } from '../editor';

export type UnsavedChoice = 'save' | 'discard' | 'cancel';

interface UnsavedGuardState {
  resolvePrompt: ((choice: UnsavedChoice) => void) | null;
}

const unsavedGuardStore = createStore<UnsavedGuardState>({ resolvePrompt: null });

function askForChoice(): Promise<UnsavedChoice> {
  // A second guarded action while the prompt is open replaces it; the first one is cancelled.
  unsavedGuardStore.getState().resolvePrompt?.('cancel');
  return new Promise((resolve) => unsavedGuardStore.setState({ resolvePrompt: resolve }));
}

export function answerUnsavedPrompt(choice: UnsavedChoice): void {
  const { resolvePrompt } = unsavedGuardStore.getState();
  unsavedGuardStore.setState({ resolvePrompt: null });
  resolvePrompt?.(choice);
}

// Runs the action right away when nothing is unsaved. Otherwise asks first: Save writes the page and
// continues (and stops if saving fails), Don't save drops the edits, Cancel does nothing.
export async function runGuarded(action: () => void | Promise<void>): Promise<boolean> {
  if (!documentStore.getState().hasUnsavedChanges) {
    await action();
    return true;
  }
  const choice = await askForChoice();
  if (choice === 'cancel') return false;
  if (choice === 'save' && !(await saveActiveDocument())) return false;
  if (choice === 'discard') setHasUnsavedChanges(false);
  await action();
  return true;
}

const selectIsPromptOpen = () => unsavedGuardStore.getState().resolvePrompt !== null;

export function useIsUnsavedPromptOpen(): boolean {
  return useSyncExternalStore(unsavedGuardStore.subscribe, selectIsPromptOpen);
}

// The main process holds the window open only while there are unsaved changes and asks here first.
export function useWindowCloseGuard(): void {
  useEffect(
    () => platformShell.onCloseRequested(() => void runGuarded(() => platformShell.confirmClose())),
    [],
  );
}

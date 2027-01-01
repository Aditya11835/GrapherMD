// Guards against losing edits: before closing tabs (or the app) it saves what autosave has not
// written yet, and asks only about tabs that still could not be saved: save, discard, or cancel.
// Also answers the main process when the window is closed, after running the close tasks other
// features register (such as a final sync).

import { useEffect, useSyncExternalStore } from 'react';
import { platformShell } from '../../adapters';
import { createStore } from '../../core/createStore';
import { emitLocalChangeToSync } from '../../core/localChangeEvents';
import { closeTabs, setTabUnsaved, tabsStore } from '../document';
import { autosaveTabs, saveTabs } from '../editor';

export type UnsavedChoice = 'save' | 'discard' | 'cancel';

interface UnsavedPrompt {
  pageTitles: string[];
  resolve: (choice: UnsavedChoice) => void;
}

const unsavedGuardStore = createStore<{ prompt: UnsavedPrompt | null }>({ prompt: null });

function askForChoice(pageTitles: string[]): Promise<UnsavedChoice> {
  // A second request while the prompt is open replaces it; the first one is cancelled.
  unsavedGuardStore.getState().prompt?.resolve('cancel');
  return new Promise((resolve) => unsavedGuardStore.setState({ prompt: { pageTitles, resolve } }));
}

export function answerUnsavedPrompt(choice: UnsavedChoice): void {
  const { prompt } = unsavedGuardStore.getState();
  unsavedGuardStore.setState({ prompt: null });
  prompt?.resolve(choice);
}

async function saveChosenTabs(tabIds: string[]): Promise<boolean> {
  const isSaved = await saveTabs(tabIds);
  if (isSaved) emitLocalChangeToSync();
  return isSaved;
}

// Asks only when one of the tabs has unsaved changes. Save writes them (and stops if that fails),
// Don't save drops them, Cancel keeps everything open. Returns whether the tabs may close.
export async function confirmCloseTabs(tabIds: Iterable<string>): Promise<boolean> {
  const closingIds = new Set(tabIds);
  const unsavedTabsOf = () => tabsStore.getState().tabs.filter((tab) => closingIds.has(tab.id) && tab.hasUnsavedChanges);
  await autosaveTabs(unsavedTabsOf().map((tab) => tab.id));
  const unsavedTabs = unsavedTabsOf();
  if (unsavedTabs.length === 0) return true;
  const choice = await askForChoice(unsavedTabs.map((tab) => tab.title));
  if (choice === 'cancel') return false;
  if (choice === 'save') return saveChosenTabs(unsavedTabs.map((tab) => tab.id));
  for (const tab of unsavedTabs) setTabUnsaved(tab.id, false);
  return true;
}

export async function requestCloseTabs(tabIds: Iterable<string>): Promise<boolean> {
  const closingIds = new Set(tabIds);
  if (!(await confirmCloseTabs(closingIds))) return false;
  closeTabs(closingIds);
  return true;
}

export async function requestCloseTab(tabId: string): Promise<boolean> {
  return requestCloseTabs([tabId]);
}

const selectPromptTitles = () => unsavedGuardStore.getState().prompt?.pageTitles ?? null;

export function useUnsavedPromptTitles(): string[] | null {
  return useSyncExternalStore(unsavedGuardStore.subscribe, selectPromptTitles);
}

type CloseTask = () => Promise<void>;

const closeTasks = new Set<CloseTask>();

// Runs once the user has agreed to close; a failing task never keeps the window open.
export function registerCloseTask(task: CloseTask): () => void {
  closeTasks.add(task);
  return () => closeTasks.delete(task);
}

async function closeWindowIfConfirmed(): Promise<void> {
  const allTabIds = tabsStore.getState().tabs.map((tab) => tab.id);
  if (!(await confirmCloseTabs(allTabIds))) return;
  await Promise.all([...closeTasks].map((task) => task().catch(() => undefined)));
  platformShell.confirmClose();
}

// The main process holds the window open only while a tab has unsaved changes or a close task is
// pending, and asks here first.
export function useWindowCloseGuard(): void {
  useEffect(() => platformShell.onCloseRequested(() => void closeWindowIfConfirmed()), []);
}

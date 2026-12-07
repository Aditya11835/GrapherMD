// Registry of the editor instance and saved state for each open tab, kept outside React so typing
// never re-renders the app. Exposes the active tab's editor to the toolbar.

import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import { tabsStore } from '../document';

// One editor per open tab plus what was last written to disk. Kept outside React so typing never
// re-renders the app; the toolbar subscribes only to which editor is active.
export interface EditorSession {
  editor: Editor;
  frontMatter: string;
  savedDoc: ProseMirrorNode;
  isVaultPage: boolean;
}

const sessionsByTabId = new Map<string, EditorSession>();
const registryStore = createStore<{ version: number }>({ version: 0 });

export function registerEditorSession(tabId: string, session: EditorSession): void {
  sessionsByTabId.set(tabId, session);
  registryStore.setState((state) => ({ version: state.version + 1 }));
}

export function unregisterEditorSession(tabId: string, editor: Editor): void {
  if (sessionsByTabId.get(tabId)?.editor !== editor) return;
  sessionsByTabId.delete(tabId);
  registryStore.setState((state) => ({ version: state.version + 1 }));
}

export function editorSessionFor(tabId: string): EditorSession | undefined {
  return sessionsByTabId.get(tabId);
}

export function markSessionSaved(tabId: string, savedDoc: ProseMirrorNode): void {
  const session = sessionsByTabId.get(tabId);
  if (session) session.savedDoc = savedDoc;
}

const subscribeToActiveEditor = (listener: () => void) => {
  const unsubscribeRegistry = registryStore.subscribe(listener);
  const unsubscribeTabs = tabsStore.subscribe(listener);
  return () => {
    unsubscribeRegistry();
    unsubscribeTabs();
  };
};

const selectActiveEditor = () => {
  const { activeTabId } = tabsStore.getState();
  return activeTabId ? (sessionsByTabId.get(activeTabId)?.editor ?? null) : null;
};

export function useActiveEditor(): Editor | null {
  return useSyncExternalStore(subscribeToActiveEditor, selectActiveEditor);
}

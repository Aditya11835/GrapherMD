import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';

// The open editor plus what was last written to disk. Kept outside React so typing never re-renders
// the app; only the toolbar subscribes, and only to the editor instance.
interface ActiveEditorState {
  editor: Editor | null;
  frontMatter: string;
  savedDoc: ProseMirrorNode | null;
}

export const activeEditorStore = createStore<ActiveEditorState>({ editor: null, frontMatter: '', savedDoc: null });

export function registerActiveEditor(editor: Editor, frontMatter: string): void {
  activeEditorStore.setState({ editor, frontMatter, savedDoc: editor.state.doc });
}

export function unregisterActiveEditor(editor: Editor): void {
  if (activeEditorStore.getState().editor !== editor) return;
  activeEditorStore.setState({ editor: null, frontMatter: '', savedDoc: null });
}

export function markDocumentSaved(savedDoc: ProseMirrorNode): void {
  activeEditorStore.setState({ savedDoc });
}

const selectEditor = () => activeEditorStore.getState().editor;

export function useActiveEditor(): Editor | null {
  return useSyncExternalStore(activeEditorStore.subscribe, selectEditor);
}

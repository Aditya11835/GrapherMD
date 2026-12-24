// Connects a tab's editor to the rest of the app: registers it, refreshes link styles when pages
// change, tracks unsaved changes, and autosaves.

import type { Editor } from '@tiptap/core';
import { useEffect } from 'react';
import { registerEditorSession, unregisterEditorSession } from './editorRegistry';
import { REFRESH_LINKS_META } from './linkBehavior';
import type { EditorContentSource } from './pageMarkdown';
import type { EditorFileInfo, EditorHost } from './types';
import { useAutosave } from './useAutosave';
import { useUnsavedTracking } from './useUnsavedTracking';

interface EditorSessionOptions {
  tabId: string;
  editor: Editor;
  content: EditorContentSource;
  fileInfo: EditorFileInfo;
  host: EditorHost;
}

export function useEditorSession({ tabId, editor, content, fileInfo, host }: EditorSessionOptions): void {
  useEffect(() => {
    registerEditorSession(tabId, { editor, frontMatter: content.frontMatter, savedDoc: editor.state.doc, isVaultPage: fileInfo.isVaultPage });
    return () => unregisterEditorSession(tabId, editor);
  }, [editor, tabId, content.frontMatter, fileInfo.isVaultPage]);

  // Link styles depend on which pages exist, so they are recomputed when pages change.
  useEffect(
    () => host.subscribeToLinkTargets(() => !editor.isDestroyed && editor.view.dispatch(editor.state.tr.setMeta(REFRESH_LINKS_META, true))),
    [editor, host],
  );

  useUnsavedTracking(editor, tabId);
  useAutosave(editor, tabId);
}

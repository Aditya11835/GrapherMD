// Tracks whether a tab's editor differs from what was last saved, and updates the tab's unsaved mark.

import type { Editor } from '@tiptap/core';
import { useEffect } from 'react';
import { findTab, setTabUnsaved } from '../document';
import { editorSessionFor } from './editorRegistry';

const SAVED_STATE_CHECK_DELAY_MS = 250;

// Any edit marks the tab unsaved at once (cheap). Comparing the whole document with the saved one
// is deferred until typing pauses, so undoing back to the saved text clears the indicator again.
export function useUnsavedTracking(editor: Editor, tabId: string): void {
  useEffect(() => {
    let savedStateCheckTimer: number | undefined;

    const compareWithSaved = () => {
      const savedDoc = editorSessionFor(tabId)?.savedDoc;
      setTabUnsaved(tabId, !savedDoc || !editor.state.doc.eq(savedDoc));
    };

    const handleUpdate = () => {
      if (!findTab(tabId)?.hasUnsavedChanges) setTabUnsaved(tabId, true);
      window.clearTimeout(savedStateCheckTimer);
      savedStateCheckTimer = window.setTimeout(compareWithSaved, SAVED_STATE_CHECK_DELAY_MS);
    };

    editor.on('update', handleUpdate);
    return () => {
      editor.off('update', handleUpdate);
      window.clearTimeout(savedStateCheckTimer);
    };
  }, [editor, tabId]);
}

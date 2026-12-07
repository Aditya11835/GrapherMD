import type { Editor } from '@tiptap/core';
import { useEffect } from 'react';
import { documentStore, setHasUnsavedChanges } from '../document';
import { activeEditorStore } from './activeEditorStore';

const SAVED_STATE_CHECK_DELAY_MS = 250;

// Any edit marks the page unsaved at once (cheap). Comparing the whole document with the saved one
// is deferred until typing pauses, so undoing back to the saved text clears the indicator again.
export function useUnsavedTracking(editor: Editor): void {
  useEffect(() => {
    let savedStateCheckTimer: number | undefined;

    const compareWithSaved = () => {
      const { savedDoc } = activeEditorStore.getState();
      setHasUnsavedChanges(!savedDoc || !editor.state.doc.eq(savedDoc));
    };

    const handleUpdate = () => {
      if (!documentStore.getState().hasUnsavedChanges) setHasUnsavedChanges(true);
      window.clearTimeout(savedStateCheckTimer);
      savedStateCheckTimer = window.setTimeout(compareWithSaved, SAVED_STATE_CHECK_DELAY_MS);
    };

    editor.on('update', handleUpdate);
    return () => {
      editor.off('update', handleUpdate);
      window.clearTimeout(savedStateCheckTimer);
    };
  }, [editor]);
}

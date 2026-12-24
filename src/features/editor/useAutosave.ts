// Autosave: writes a tab's page to disk once typing has paused for a moment, straight away when the
// window loses focus, and when autosave is turned back on, so pages rarely sit with unsaved edits.

import type { Editor } from '@tiptap/core';
import { useEffect } from 'react';
import { isAutosaveEnabled, onAutosavePreferenceChange } from './autosavePreference';
import { autosaveTab } from './documentActions';

const AUTOSAVE_DELAY_MS = 1000;

export function useAutosave(editor: Editor, tabId: string): void {
  useEffect(() => {
    let autosaveTimer: number | undefined;

    const saveNow = () => {
      autosaveTimer = undefined;
      void autosaveTab(tabId);
    };
    const saveAfterPause = () => {
      window.clearTimeout(autosaveTimer);
      autosaveTimer = window.setTimeout(saveNow, AUTOSAVE_DELAY_MS);
    };
    const saveIfPending = () => {
      if (autosaveTimer === undefined) return;
      window.clearTimeout(autosaveTimer);
      saveNow();
    };

    const saveWhenTurnedOn = () => {
      if (isAutosaveEnabled()) saveNow();
    };

    editor.on('update', saveAfterPause);
    window.addEventListener('blur', saveIfPending);
    const stopFollowingPreference = onAutosavePreferenceChange(saveWhenTurnedOn);
    return () => {
      stopFollowingPreference();
      editor.off('update', saveAfterPause);
      window.removeEventListener('blur', saveIfPending);
      window.clearTimeout(autosaveTimer);
    };
  }, [editor, tabId]);
}

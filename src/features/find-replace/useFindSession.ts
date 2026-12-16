// Connects the find bar to the active tab's editor: runs the search whenever the text or options
// change, clears the highlights from an editor the bar leaves (tab switch or close), and reads the
// editor's matches for the count.

import type { Editor } from '@tiptap/core';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { TextSearchOptions } from '../../core/textSearch';
import { closeSearch, findStateOf, runSearch } from './findCommands';
import type { FindState } from './types';

export function useSearchSync(editor: Editor | null, isOpen: boolean, query: string, options: TextSearchOptions): void {
  useEffect(() => {
    if (!editor || !isOpen) return;
    return () => closeSearch(editor, false);
  }, [editor, isOpen]);

  useEffect(() => {
    if (editor && isOpen) runSearch(editor, { query, options });
  }, [editor, isOpen, query, options]);
}

export function useEditorFindState(editor: Editor): FindState {
  const subscribe = useCallback(
    (listener: () => void) => {
      editor.on('transaction', listener);
      return () => {
        editor.off('transaction', listener);
      };
    },
    [editor],
  );
  return useSyncExternalStore(subscribe, () => findStateOf(editor));
}

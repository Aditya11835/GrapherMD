// Window-wide find shortcuts, so they work from the title field and sidebar too: Ctrl+F opens find,
// Ctrl+H (Cmd+Option+F on macOS) opens find and replace, and F3 and Shift+F3 move between matches.

import type { Editor } from '@tiptap/core';
import { useEffect } from 'react';
import { platformShell } from '../../adapters';
import { isReplaceOnPrimaryOptionF } from '../../components';
import { escapeRegExp } from '../../core/textSearch';
import { stepToMatch } from './findCommands';
import { isFindBarOpen, openFindBar, useFindBarState } from './findBarStore';
import type { FindRow } from './types';

const isMac = platformShell.platform === 'darwin';
const MAX_PREFILL_LENGTH = 200;

// Letters are read from event.code: with Option held, macOS reports "ƒ" as the key for F.
function findRowFor(event: KeyboardEvent): FindRow | null {
  const isPrimaryModifierPressed = isMac ? event.metaKey : event.ctrlKey;
  if (!isPrimaryModifierPressed || event.shiftKey) return null;
  if (event.code === 'KeyF' && !event.altKey) return 'find';
  if (event.code === 'KeyF') return isReplaceOnPrimaryOptionF ? 'replace' : null;
  if (event.code === 'KeyH' && !event.altKey && !isReplaceOnPrimaryOptionF) return 'replace';
  return null;
}

// A short single-line selection becomes the search text.
function selectedSearchText(editor: Editor, isRegex: boolean): string | null {
  const { from, to, empty } = editor.state.selection;
  if (empty) return null;
  const selectedText = editor.state.doc.textBetween(from, to, '\n');
  if (selectedText.includes('\n') || selectedText.length > MAX_PREFILL_LENGTH) return null;
  return isRegex ? escapeRegExp(selectedText) : selectedText;
}

export function useFindShortcuts(editor: Editor | null): void {
  const { options } = useFindBarState();
  const isRegex = options.isRegex;

  useEffect(() => {
    if (!editor) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F3' && isFindBarOpen()) {
        event.preventDefault();
        stepToMatch(editor, event.shiftKey ? -1 : 1);
        return;
      }
      const row = findRowFor(event);
      if (!row) return;
      event.preventDefault();
      const isFromEditor = editor.view.dom.contains(document.activeElement);
      openFindBar(row, isFromEditor ? selectedSearchText(editor, isRegex) : null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editor, isRegex]);
}

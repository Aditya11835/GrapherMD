// Table keys. Enter moves to the cell below (adding a row at the end) and Enter on a typed "| a | b |"
// line starts a table, as in Obsidian. Rows and columns, as in Notion: Ctrl+Enter and Ctrl+Shift+Enter
// insert a row below or above, Ctrl+Alt+arrows move the row or column, Ctrl+D duplicates it, and
// Delete removes whole selected rows or columns. Tab and Shift+Tab come from the table extension.

import { Extension, type Editor, type KeyboardShortcutCommand } from '@tiptap/core';
import { isSlashMenuOpen } from '../slash-menu';
import { moveToCellBelow, startTableFromPipeRow } from './tableEdits';
import { deleteSelectedLines, duplicateLines, insertLine, moveLines } from './tableLines';
import { isWholeLineSelected } from './tableSelection';

// Ahead of code blocks, list items, and hard breaks (Ctrl+Enter), whose keys would otherwise run first.
const TABLE_KEYS_PRIORITY = 120;

const inTable = (run: (editor: Editor) => boolean): KeyboardShortcutCommand => ({ editor }) => editor.isActive('table') && run(editor);

export const TableKeys = Extension.create({
  name: 'tableKeys',
  priority: TABLE_KEYS_PRIORITY,

  addKeyboardShortcuts() {
    return {
      // The slash menu takes Enter to choose its item.
      Enter: ({ editor }) => !isSlashMenuOpen() && (moveToCellBelow(editor) || startTableFromPipeRow(editor)),
      'Mod-Enter': inTable((editor) => insertLine(editor, 'row', 'after')),
      'Mod-Shift-Enter': inTable((editor) => insertLine(editor, 'row', 'before')),
      'Mod-Alt-ArrowUp': inTable((editor) => moveLines(editor, 'row', -1)),
      'Mod-Alt-ArrowDown': inTable((editor) => moveLines(editor, 'row', 1)),
      'Mod-Alt-ArrowLeft': inTable((editor) => moveLines(editor, 'column', -1)),
      'Mod-Alt-ArrowRight': inTable((editor) => moveLines(editor, 'column', 1)),
      'Mod-d': inTable((editor) => duplicateLines(editor, isWholeLineSelected(editor, 'column') && !isWholeLineSelected(editor, 'row') ? 'column' : 'row')),
      Backspace: inTable(deleteSelectedLines),
      Delete: inTable(deleteSelectedLines),
    };
  },
});

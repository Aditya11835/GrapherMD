// The right-click menu's commands in the editor: Undo and Redo from the editor's own history,
// Cut, Copy, and Paste on the selection, and Select all, grouped as the menu shows them.

import type { Editor } from '@tiptap/core';
import { redoShortcutLabel, shortcutLabel } from '../../components';
import { notify } from '../notifications';
import type { MenuCommand } from './types';

function runClipboardCommand(editor: Editor, command: 'cut' | 'copy'): void {
  editor.view.focus();
  document.execCommand(command);
}

// The desktop app allows the paste command directly; browsers refuse it and need the clipboard API.
async function pasteIntoEditor(editor: Editor): Promise<void> {
  editor.view.focus();
  if (document.execCommand('paste')) return;
  try {
    editor.view.pasteText(await navigator.clipboard.readText());
  } catch {
    notify(`Paste is blocked here. Use ${shortcutLabel('V')} instead.`, 'error');
  }
}

export function editorMenuCommands(editor: Editor): MenuCommand[][] {
  const hasSelection = !editor.state.selection.empty;
  return [
    [
      { label: 'Undo', shortcut: shortcutLabel('Z'), isDisabled: !editor.can().undo(), run: () => editor.chain().focus().undo().run() },
      { label: 'Redo', shortcut: redoShortcutLabel(), isDisabled: !editor.can().redo(), run: () => editor.chain().focus().redo().run() },
    ],
    [
      { label: 'Cut', shortcut: shortcutLabel('X'), isDisabled: !hasSelection, run: () => runClipboardCommand(editor, 'cut') },
      { label: 'Copy', shortcut: shortcutLabel('C'), isDisabled: !hasSelection, run: () => runClipboardCommand(editor, 'copy') },
      { label: 'Paste', shortcut: shortcutLabel('V'), isDisabled: false, run: () => void pasteIntoEditor(editor) },
    ],
    [{ label: 'Select all', shortcut: shortcutLabel('A'), isDisabled: false, run: () => editor.chain().focus().selectAll().run() }],
  ];
}

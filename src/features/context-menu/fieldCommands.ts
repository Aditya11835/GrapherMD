// The right-click menu's commands outside the editor: Undo, Redo, Cut, Copy, Paste, and Select all
// in text fields (the page title, rename and search boxes), and Copy for selected read-only text.

import { redoShortcutLabel, shortcutLabel } from '../../components';
import type { ContextMenuTarget, MenuCommand, TextField } from './types';

type EditCommand = 'undo' | 'redo' | 'cut' | 'copy' | 'paste';

function runInField(field: TextField, command: EditCommand): void {
  field.focus();
  document.execCommand(command);
}

function selectAllInField(field: TextField): void {
  field.focus();
  field.select();
}

function textFieldCommands(field: TextField, canUndo: boolean, canRedo: boolean): MenuCommand[][] {
  const hasSelection = field.selectionStart !== field.selectionEnd;
  const isEditable = !field.readOnly && !field.disabled;
  return [
    [
      { label: 'Undo', shortcut: shortcutLabel('Z'), isDisabled: !isEditable || !canUndo, run: () => runInField(field, 'undo') },
      { label: 'Redo', shortcut: redoShortcutLabel(), isDisabled: !isEditable || !canRedo, run: () => runInField(field, 'redo') },
    ],
    [
      { label: 'Cut', shortcut: shortcutLabel('X'), isDisabled: !isEditable || !hasSelection, run: () => runInField(field, 'cut') },
      { label: 'Copy', shortcut: shortcutLabel('C'), isDisabled: !hasSelection, run: () => runInField(field, 'copy') },
      { label: 'Paste', shortcut: shortcutLabel('V'), isDisabled: !isEditable, run: () => runInField(field, 'paste') },
    ],
    [{ label: 'Select all', shortcut: shortcutLabel('A'), isDisabled: false, run: () => selectAllInField(field) }],
  ];
}

const readOnlyCommands = (): MenuCommand[][] => [
  [{ label: 'Copy', shortcut: shortcutLabel('C'), isDisabled: false, run: () => document.execCommand('copy') }],
];

export function fieldMenuCommands(target: Extract<ContextMenuTarget, { kind: 'text-field' | 'read-only' }>): MenuCommand[][] {
  return target.kind === 'text-field' ? textFieldCommands(target.field, target.canUndo, target.canRedo) : readOnlyCommands();
}

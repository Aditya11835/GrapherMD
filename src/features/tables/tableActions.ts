// The table actions the menus offer: the right-click Table submenu inside a cell (rows, columns, cell
// color, alignment, delete), and the menu of a row or column handle, which acts on that whole line.

import type { Editor } from '@tiptap/core';
import { primaryAltShortcutLabel, shortcutLabel } from '../../components';
import { chooseCellColor } from './tableCellColor';
import { currentColumnAlignment, setColumnAlignment, type ColumnAlignment } from './tableEdits';
import { copyLines, deleteLines, duplicateLines, insertLine, moveLines } from './tableLines';
import { selectedLines, type TableAxis } from './tableSelection';

export interface TableAction {
  label: string;
  isDisabled: boolean;
  // Set for the alignment choices: whether the column has that alignment now.
  isChecked?: boolean;
  shortcut?: string;
  run: () => void;
}

interface AxisWords {
  noun: string;
  before: string;
  after: string;
  backward: string;
  forward: string;
  backwardKey: string;
  forwardKey: string;
}

const AXIS_WORDS: Record<TableAxis, AxisWords> = {
  row: { noun: 'row', before: 'above', after: 'below', backward: 'up', forward: 'down', backwardKey: 'Up', forwardKey: 'Down' },
  column: { noun: 'column', before: 'left', after: 'right', backward: 'left', forward: 'right', backwardKey: 'Left', forwardKey: 'Right' },
};

const ALIGNMENT_LABELS: Record<ColumnAlignment, string> = { left: 'Align left', center: 'Align center', right: 'Align right' };

// "Insert row above" in the cell menu; "Insert above" in a row's own menu.
function labelFor(verb: string, axis: TableAxis, isLineMenu: boolean, place = ''): string {
  return [verb, isLineMenu ? '' : AXIS_WORDS[axis].noun, place].filter(Boolean).join(' ');
}

function insertActions(editor: Editor, axis: TableAxis, isLineMenu: boolean): TableAction[] {
  const { before, after } = AXIS_WORDS[axis];
  const isRow = axis === 'row';
  return [
    { label: labelFor('Insert', axis, isLineMenu, before), isDisabled: false, shortcut: isRow ? shortcutLabel('Enter', true) : undefined, run: () => insertLine(editor, axis, 'before') },
    { label: labelFor('Insert', axis, isLineMenu, after), isDisabled: false, shortcut: isRow ? shortcutLabel('Enter') : undefined, run: () => insertLine(editor, axis, 'after') },
  ];
}

function moveActions(editor: Editor, axis: TableAxis, isLineMenu: boolean): TableAction[] {
  const lines = selectedLines(editor, axis);
  const { backward, forward, backwardKey, forwardKey } = AXIS_WORDS[axis];
  return [
    { label: labelFor('Move', axis, isLineMenu, backward), isDisabled: !lines || lines.start === 0, shortcut: primaryAltShortcutLabel(backwardKey), run: () => moveLines(editor, axis, -1) },
    { label: labelFor('Move', axis, isLineMenu, forward), isDisabled: !lines || lines.end >= lines.count, shortcut: primaryAltShortcutLabel(forwardKey), run: () => moveLines(editor, axis, 1) },
  ];
}

function duplicateAction(editor: Editor, axis: TableAxis, isLineMenu: boolean): TableAction {
  return { label: labelFor('Duplicate', axis, isLineMenu), isDisabled: false, shortcut: shortcutLabel('D'), run: () => duplicateLines(editor, axis) };
}

// In a handle's menu the line is already selected, so the usual Copy key copies it.
function copyAction(editor: Editor, axis: TableAxis, isLineMenu: boolean): TableAction {
  return { label: labelFor('Copy', axis, isLineMenu), isDisabled: false, shortcut: isLineMenu ? shortcutLabel('C') : undefined, run: () => copyLines(editor, axis) };
}

function deleteAction(editor: Editor, axis: TableAxis, isLineMenu: boolean): TableAction {
  return { label: labelFor('Delete', axis, false), isDisabled: false, shortcut: isLineMenu ? 'Delete' : undefined, run: () => deleteLines(editor, axis) };
}

function alignmentActions(editor: Editor): TableAction[] {
  const currentAlignment = currentColumnAlignment(editor);
  return (['left', 'center', 'right'] as const).map((alignment) => ({
    label: ALIGNMENT_LABELS[alignment],
    isDisabled: false,
    isChecked: currentAlignment === alignment,
    // Choosing the current alignment again clears it.
    run: () => setColumnAlignment(editor, currentAlignment === alignment ? null : alignment),
  }));
}

function colorAction(editor: Editor, label: string): TableAction {
  return { label, isDisabled: false, run: () => chooseCellColor(editor) };
}

export function isTableActive(editor: Editor): boolean {
  return editor.isEditable && editor.isActive('table');
}

export function tableActionGroups(editor: Editor): TableAction[][] {
  const forBothAxes = (build: (axis: TableAxis) => TableAction[]) => [...build('row'), ...build('column')];
  return [
    forBothAxes((axis) => insertActions(editor, axis, false)),
    forBothAxes((axis) => moveActions(editor, axis, false)),
    [duplicateAction(editor, 'row', false), duplicateAction(editor, 'column', false), copyAction(editor, 'row', false), copyAction(editor, 'column', false)],
    [colorAction(editor, 'Cell color')],
    alignmentActions(editor),
    [deleteAction(editor, 'row', false), deleteAction(editor, 'column', false), { label: 'Delete table', isDisabled: false, run: () => editor.chain().focus().deleteTable().run() }],
  ];
}

export function tableLineActionGroups(editor: Editor, axis: TableAxis): TableAction[][] {
  return [
    insertActions(editor, axis, true),
    moveActions(editor, axis, true),
    [duplicateAction(editor, axis, true), copyAction(editor, axis, true)],
    ...(axis === 'column' ? [alignmentActions(editor)] : []),
    [colorAction(editor, 'Color')],
    [deleteAction(editor, axis, true)],
  ];
}

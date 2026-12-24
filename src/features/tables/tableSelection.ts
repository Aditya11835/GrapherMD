// Selecting inside a table by row and column index: the caret into one cell, or whole rows and columns
// as a cell selection. Also tells which rows and columns the selection covers.

import type { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { CellSelection, isInTable, selectedRect, TableMap } from '@tiptap/pm/tables';

export type TableAxis = 'row' | 'column';

export interface LineRange {
  tablePosition: number;
  // First and one-past-last index of the selected rows or columns.
  start: number;
  end: number;
  // How many rows or columns the table has along that axis.
  count: number;
}

function cellPositionAt(editor: Editor, tablePosition: number, row: number, column: number): number | null {
  const tableNode = editor.state.doc.nodeAt(tablePosition);
  if (!tableNode) return null;
  const map = TableMap.get(tableNode);
  const cellOffset = map.map[Math.min(row, map.height - 1) * map.width + Math.min(column, map.width - 1)];
  return cellOffset === undefined ? null : tablePosition + 1 + cellOffset;
}

// Puts the caret in a cell, textOffset characters into its line (clamped to the line's length).
export function selectCellAt(editor: Editor, tablePosition: number, row: number, column: number, textOffset = 0): void {
  const cellPosition = cellPositionAt(editor, tablePosition, row, column);
  if (cellPosition === null) return;
  const { doc } = editor.state;
  const lineLength = doc.nodeAt(cellPosition + 1)?.content.size ?? 0;
  const selection = TextSelection.near(doc.resolve(cellPosition + 2 + Math.min(textOffset, lineLength)));
  editor.view.dispatch(editor.state.tr.setSelection(selection).scrollIntoView());
}

// Selects rows (or columns) start to end - 1 across the whole table.
export function selectLines(editor: Editor, tablePosition: number, axis: TableAxis, start: number, end: number): void {
  const tableNode = editor.state.doc.nodeAt(tablePosition);
  if (!tableNode) return;
  const { width, height } = TableMap.get(tableNode);
  const anchor = axis === 'row' ? cellPositionAt(editor, tablePosition, start, 0) : cellPositionAt(editor, tablePosition, 0, start);
  const head = axis === 'row' ? cellPositionAt(editor, tablePosition, end - 1, width - 1) : cellPositionAt(editor, tablePosition, height - 1, end - 1);
  if (anchor === null || head === null) return;
  const { doc } = editor.state;
  editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(doc, anchor, head)));
}

export function selectedLines(editor: Editor, axis: TableAxis): LineRange | null {
  if (!isInTable(editor.state)) return null;
  const rect = selectedRect(editor.state);
  const tablePosition = rect.tableStart - 1;
  if (axis === 'row') return { tablePosition, start: rect.top, end: rect.bottom, count: rect.map.height };
  return { tablePosition, start: rect.left, end: rect.right, count: rect.map.width };
}

// True when whole rows (or columns) are selected, such as after clicking a row's handle.
export function isWholeLineSelected(editor: Editor, axis: TableAxis): boolean {
  const { selection } = editor.state;
  if (!(selection instanceof CellSelection)) return false;
  return axis === 'row' ? selection.isRowSelection() : selection.isColSelection();
}

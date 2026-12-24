// Editing commands for Markdown tables: moving to the cell below (adding a row at the end), adding a row
// or column at the table's edge, setting a column's alignment, and turning a typed "| a | b |" line
// into a table.

import type { Editor, JSONContent } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { CellSelection, isInTable, selectedRect, TableMap } from '@tiptap/pm/tables';
import { parsePipeRow } from '../../core/markdownTableRow';
import { selectCellAt } from './tableSelection';

export type ColumnAlignment = 'left' | 'center' | 'right';

// Enter in a cell goes to the cell below, adding a row when the caret is in the last one.
export function moveToCellBelow(editor: Editor): boolean {
  const { state } = editor;
  if (!isInTable(state) || state.selection instanceof CellSelection) return false;
  const { bottom, map } = selectedRect(state);
  if (bottom >= map.height && !editor.commands.addRowAfter()) return false;
  const rect = selectedRect(editor.state);
  selectCellAt(editor, rect.tableStart - 1, rect.bottom, rect.left);
  return true;
}

function tableSize(tableNode: ProseMirrorNode): { rows: number; columns: number } {
  const map = TableMap.get(tableNode);
  return { rows: map.height, columns: map.width };
}

export function appendRow(editor: Editor, tablePosition: number): void {
  const tableNode = editor.state.doc.nodeAt(tablePosition);
  if (!tableNode) return;
  const { rows } = tableSize(tableNode);
  selectCellAt(editor, tablePosition, rows - 1, 0);
  if (editor.chain().focus().addRowAfter().run()) selectCellAt(editor, tablePosition, rows, 0);
}

export function appendColumn(editor: Editor, tablePosition: number): void {
  const tableNode = editor.state.doc.nodeAt(tablePosition);
  if (!tableNode) return;
  const { columns } = tableSize(tableNode);
  selectCellAt(editor, tablePosition, 0, columns - 1);
  if (editor.chain().focus().addColumnAfter().run()) selectCellAt(editor, tablePosition, 0, columns);
}

// Markdown aligns whole columns, so every cell of the selected columns takes the alignment.
export function setColumnAlignment(editor: Editor, alignment: ColumnAlignment | null): boolean {
  if (!isInTable(editor.state)) return false;
  const rect = selectedRect(editor.state);
  const transaction = editor.state.tr;
  for (let column = rect.left; column < rect.right; column += 1) {
    for (let row = 0; row < rect.map.height; row += 1) {
      const cellOffset = rect.map.map[row * rect.map.width + column];
      const cellNode = cellOffset === undefined ? null : transaction.doc.nodeAt(rect.tableStart + cellOffset);
      if (cellOffset !== undefined && cellNode) transaction.setNodeMarkup(rect.tableStart + cellOffset, undefined, { ...cellNode.attrs, align: alignment });
    }
  }
  editor.view.dispatch(transaction);
  return true;
}

export function currentColumnAlignment(editor: Editor): ColumnAlignment | null {
  const alignment: unknown = editor.getAttributes(editor.isActive('tableHeader') ? 'tableHeader' : 'tableCell').align;
  return alignment === 'left' || alignment === 'center' || alignment === 'right' ? alignment : null;
}

export function isInHeaderRow(editor: Editor): boolean {
  return isInTable(editor.state) && selectedRect(editor.state).top === 0;
}

function cellContent(cellType: 'tableHeader' | 'tableCell', text: string): JSONContent {
  return { type: cellType, content: [{ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] }] };
}

export function tableContent(headerTexts: string[], bodyRowCount: number): JSONContent {
  const headerRow = { type: 'tableRow', content: headerTexts.map((text) => cellContent('tableHeader', text)) };
  const bodyRow = () => ({ type: 'tableRow', content: headerTexts.map(() => cellContent('tableCell', '')) });
  return { type: 'table', content: [headerRow, ...Array.from({ length: bodyRowCount }, bodyRow)] };
}

// Enter on a top-level line like "| Name | Date |" makes it the header of a new table.
export function startTableFromPipeRow(editor: Editor): boolean {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.depth !== 1 || $from.parent.type.name !== 'paragraph') return false;
  const headerTexts = parsePipeRow($from.parent.textContent);
  if (!headerTexts) return false;
  const tablePosition = $from.before();
  if (!editor.chain().insertContentAt({ from: tablePosition, to: $from.after() }, tableContent(headerTexts, 1)).run()) return false;
  selectCellAt(editor, tablePosition, 1, 0);
  return true;
}

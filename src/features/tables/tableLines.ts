// Whole-row and whole-column operations, as Notion offers them: insert, move one step or to any index
// (dragging a handle), duplicate, copy to the clipboard, and delete. Each acts on the rows or columns
// the selection covers, so the caret's line and lines selected from a handle work the same way.

import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { CellSelection, moveTableColumn, moveTableRow, TableMap } from '@tiptap/pm/tables';
import { isWholeLineSelected, selectCellAt, selectedLines, selectLines, type TableAxis } from './tableSelection';

export type LineSide = 'before' | 'after';

const otherAxis = (axis: TableAxis): TableAxis => (axis === 'row' ? 'column' : 'row');

function placeCaret(editor: Editor, tablePosition: number, axis: TableAxis, lineIndex: number, crossIndex: number, textOffset = 0): void {
  if (axis === 'row') selectCellAt(editor, tablePosition, lineIndex, crossIndex, textOffset);
  else selectCellAt(editor, tablePosition, crossIndex, lineIndex, textOffset);
}

function addLine(editor: Editor, axis: TableAxis, side: LineSide): boolean {
  const chain = editor.chain().focus();
  if (axis === 'row') return (side === 'before' ? chain.addRowBefore() : chain.addRowAfter()).run();
  return (side === 'before' ? chain.addColumnBefore() : chain.addColumnAfter()).run();
}

export function insertLine(editor: Editor, axis: TableAxis, side: LineSide): boolean {
  const lines = selectedLines(editor, axis);
  const crossLines = selectedLines(editor, otherAxis(axis));
  if (!lines || !crossLines || !addLine(editor, axis, side)) return false;
  placeCaret(editor, lines.tablePosition, axis, side === 'before' ? lines.start : lines.end, crossLines.start);
  return true;
}

export function moveLineTo(editor: Editor, tablePosition: number, axis: TableAxis, from: number, to: number, shouldSelect = true): boolean {
  const options = { from, to, select: shouldSelect, pos: tablePosition + 1 };
  const command = axis === 'row' ? moveTableRow(options) : moveTableColumn(options);
  return command(editor.state, editor.view.dispatch);
}

// Moves the selected rows (or columns) one step by moving their neighbor across them, then puts the
// selection or the caret back on the moved lines.
export function moveLines(editor: Editor, axis: TableAxis, step: -1 | 1): boolean {
  const lines = selectedLines(editor, axis);
  const crossLines = selectedLines(editor, otherAxis(axis));
  if (!lines || !crossLines) return false;
  const neighbor = step < 0 ? lines.start - 1 : lines.end;
  if (neighbor < 0 || neighbor >= lines.count) return true;
  const wasCellSelection = editor.state.selection instanceof CellSelection;
  const textOffset = editor.state.selection.$from.parentOffset;
  if (!moveLineTo(editor, lines.tablePosition, axis, neighbor, step < 0 ? lines.end - 1 : lines.start, false)) return false;
  if (wasCellSelection) selectLines(editor, lines.tablePosition, axis, lines.start + step, lines.end + step);
  else placeCaret(editor, lines.tablePosition, axis, lines.start + step, crossLines.start, textOffset);
  return true;
}

function copiedRows(tableNode: ProseMirrorNode, start: number, end: number): { insertOffset: number; rows: ProseMirrorNode[] } {
  const rows: ProseMirrorNode[] = [];
  let insertOffset = 0;
  tableNode.forEach((row, offset, index) => {
    if (index >= start && index < end) rows.push(row.copy(row.content));
    if (index < end) insertOffset = offset + row.nodeSize;
  });
  return { insertOffset, rows };
}

function duplicateColumns(editor: Editor, tableNode: ProseMirrorNode, tablePosition: number, start: number, end: number): void {
  const map = TableMap.get(tableNode);
  const transaction = editor.state.tr;
  // Bottom row first, so the positions of the rows above stay valid.
  for (let row = map.height - 1; row >= 0; row -= 1) {
    const cellOffsets = map.map.slice(row * map.width + start, row * map.width + end);
    const copies = cellOffsets.map((cellOffset) => tableNode.nodeAt(cellOffset)).filter((cell): cell is ProseMirrorNode => cell !== null);
    const lastOffset = cellOffsets[cellOffsets.length - 1];
    const lastCell = lastOffset === undefined ? null : tableNode.nodeAt(lastOffset);
    if (lastOffset !== undefined && lastCell) transaction.insert(tablePosition + 1 + lastOffset + lastCell.nodeSize, copies.map((cell) => cell.copy(cell.content)));
  }
  editor.view.dispatch(transaction);
}

// The copies go right after the originals and end up selected.
export function duplicateLines(editor: Editor, axis: TableAxis): boolean {
  const lines = selectedLines(editor, axis);
  const tableNode = lines ? editor.state.doc.nodeAt(lines.tablePosition) : null;
  if (!lines || !tableNode) return false;
  const { tablePosition, start, end } = lines;
  if (axis === 'row') {
    const { insertOffset, rows } = copiedRows(tableNode, start, end);
    editor.view.dispatch(editor.state.tr.insert(tablePosition + 1 + insertOffset, rows));
  } else {
    duplicateColumns(editor, tableNode, tablePosition, start, end);
  }
  selectLines(editor, tablePosition, axis, end, end + (end - start));
  editor.commands.focus();
  return true;
}

// Selects the whole rows (or columns) and copies them; pasting into a cell fills the table from there.
export function copyLines(editor: Editor, axis: TableAxis): boolean {
  const lines = selectedLines(editor, axis);
  if (!lines) return false;
  selectLines(editor, lines.tablePosition, axis, lines.start, lines.end);
  editor.view.focus();
  return document.execCommand('copy');
}

export function deleteLines(editor: Editor, axis: TableAxis): boolean {
  const lines = selectedLines(editor, axis);
  if (!lines) return false;
  const chain = editor.chain().focus();
  if (lines.end - lines.start >= lines.count) return chain.deleteTable().run();
  return (axis === 'row' ? chain.deleteRow() : chain.deleteColumn()).run();
}

// Delete or Backspace with whole rows or columns selected removes them, instead of clearing the cells.
export function deleteSelectedLines(editor: Editor): boolean {
  const isRowSelected = isWholeLineSelected(editor, 'row');
  const isColumnSelected = isWholeLineSelected(editor, 'column');
  if (isRowSelected && isColumnSelected) return editor.chain().focus().deleteTable().run();
  if (isRowSelected) return deleteLines(editor, 'row');
  if (isColumnSelected) return deleteLines(editor, 'column');
  return false;
}

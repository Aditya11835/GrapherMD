// Reads a rendered table for its hover controls: the table's document position, a row or column's
// index, and element boxes relative to the page body the controls are placed in.

import type { Editor } from '@tiptap/core';
import type { TableAxis } from './tableSelection';

export const TABLE_CONTROL_CLASS = 'table-control';

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function boxWithin(element: Element, container: HTMLElement): Box {
  const rect = element.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  return { top: rect.top - containerRect.top, left: rect.left - containerRect.left, width: rect.width, height: rect.height };
}

export function tablePositionOf(editor: Editor, tableElement: HTMLTableElement): number | null {
  if (!tableElement.isConnected) return null;
  const $inside = editor.state.doc.resolve(editor.view.posAtDOM(tableElement, 0));
  for (let depth = $inside.depth; depth > 0; depth -= 1) {
    if ($inside.node(depth).type.name === 'table') return $inside.before(depth);
  }
  return null;
}

export function lineIndexOf(cellElement: HTMLTableCellElement, axis: TableAxis): number {
  const rowElement = cellElement.parentElement;
  if (axis === 'column') return cellElement.cellIndex;
  return rowElement instanceof HTMLTableRowElement ? rowElement.rowIndex : 0;
}

// The table's rows, or the cells of its first row standing for its columns.
export function lineElementsOf(tableElement: HTMLTableElement, axis: TableAxis): HTMLElement[] {
  return axis === 'row' ? Array.from(tableElement.rows) : Array.from(tableElement.rows[0]?.cells ?? []);
}

// A table wider than the page scrolls sideways inside its wrapper; this is the part on screen.
export function visibleTableBox(tableElement: HTMLTableElement, container: HTMLElement): Box {
  const tableBox = boxWithin(tableElement, container);
  const wrapperBox = boxWithin(tableElement.closest('.tableWrapper') ?? tableElement, container);
  const left = Math.max(tableBox.left, wrapperBox.left);
  const right = Math.min(tableBox.left + tableBox.width, wrapperBox.left + wrapperBox.width);
  return { ...tableBox, left, width: Math.max(0, right - left) };
}

export function isTableControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(`.${TABLE_CONTROL_CLASS}`) !== null;
}

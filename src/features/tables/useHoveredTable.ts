// Tracks the table and cell under the pointer for the table's hover controls. The controls stay while
// the pointer is on them or close to the table, so moving from a cell to a handle never hides them,
// and they are placed again whenever the document changes (rows grow, tables are redrawn).

import type { Editor } from '@tiptap/core';
import { useEffect, useRef, useState } from 'react';
import { isTableControl } from './tableDom';

// How far outside the table the pointer can go, toward the handles, before the controls hide.
const NEAR_TABLE_MARGIN = 28;

export interface HoveredTable {
  tableElement: HTMLTableElement;
  cellElement: HTMLTableCellElement;
}

function isNearTable(tableElement: HTMLTableElement, event: MouseEvent): boolean {
  const rect = tableElement.getBoundingClientRect();
  const isWithinX = event.clientX >= rect.left - NEAR_TABLE_MARGIN && event.clientX <= rect.right + NEAR_TABLE_MARGIN;
  return isWithinX && event.clientY >= rect.top - NEAR_TABLE_MARGIN && event.clientY <= rect.bottom + NEAR_TABLE_MARGIN;
}

function nextHovered(current: HoveredTable | null, event: MouseEvent, editorElement: HTMLElement): HoveredTable | null {
  const target = event.target instanceof Element ? event.target : null;
  const cellElement = target?.closest('td, th');
  const tableElement = cellElement?.closest('table');
  const isEditorCell = cellElement instanceof HTMLTableCellElement && tableElement instanceof HTMLTableElement && editorElement.contains(tableElement);
  if (isEditorCell) return current?.cellElement === cellElement ? current : { tableElement, cellElement };
  if (!current || isTableControl(target)) return current;
  return isNearTable(current.tableElement, event) ? current : null;
}

// While isFrozen (a handle is being dragged) the hovered table does not change.
export function useHoveredTable(editor: Editor, isFrozen: boolean): HoveredTable | null {
  const [hoveredTable, setHoveredTable] = useState<HoveredTable | null>(null);
  const [, setLayoutVersion] = useState(0);
  const isFrozenRef = useRef(isFrozen);
  useEffect(() => {
    isFrozenRef.current = isFrozen;
  }, [isFrozen]);

  useEffect(() => {
    const editorElement = editor.view.dom;
    const container = editorElement.closest<HTMLElement>('.page-editor-body');
    if (!container) return;
    const followPointer = (event: MouseEvent) => !isFrozenRef.current && setHoveredTable((current) => nextHovered(current, event, editorElement));
    const hide = () => !isFrozenRef.current && setHoveredTable(null);
    container.addEventListener('mouseover', followPointer);
    container.addEventListener('mouseleave', hide);
    return () => {
      container.removeEventListener('mouseover', followPointer);
      container.removeEventListener('mouseleave', hide);
    };
  }, [editor]);

  useEffect(() => {
    const placeAgain = () => {
      setHoveredTable((current) => (current?.cellElement.isConnected ? current : null));
      setLayoutVersion((version) => version + 1);
    };
    editor.on('update', placeAgain);
    return () => {
      editor.off('update', placeAgain);
    };
  }, [editor]);

  return editor.isEditable ? hoveredTable : null;
}

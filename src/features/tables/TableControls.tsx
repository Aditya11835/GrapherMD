// The hover controls of the table under the pointer: grip handles for its row and column, "+" bars on
// its bottom and right edges, and the line showing where a dragged row or column will drop.

import type { Editor } from '@tiptap/core';
import { useState, type CSSProperties } from 'react';
import { boxWithin, lineElementsOf, tablePositionOf } from './tableDom';
import { TableEdgeButtons } from './TableEdgeButtons';
import { TableLineHandle, type OpenLineMenu } from './TableLineHandle';
import type { TableAxis } from './tableSelection';
import { useHoveredTable } from './useHoveredTable';

interface DragState {
  axis: TableAxis;
  slot: number;
}

function dropIndicatorStyle({ axis, slot }: DragState, tableElement: HTMLTableElement, container: HTMLElement): CSSProperties | null {
  const lineElements = lineElementsOf(tableElement, axis);
  const lineElement = lineElements[Math.min(slot, lineElements.length - 1)];
  if (!lineElement) return null;
  const lineBox = boxWithin(lineElement, container);
  const tableBox = boxWithin(tableElement, container);
  const isAfterLast = slot >= lineElements.length;
  if (axis === 'row') return { top: isAfterLast ? lineBox.top + lineBox.height : lineBox.top, left: tableBox.left, width: tableBox.width };
  return { left: isAfterLast ? lineBox.left + lineBox.width : lineBox.left, top: tableBox.top, height: tableBox.height };
}

export function TableControls({ editor, onOpenLineMenu }: { editor: Editor; onOpenLineMenu: OpenLineMenu }) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const hoveredTable = useHoveredTable(editor, dragState !== null);
  const container = editor.view.dom.closest<HTMLElement>('.page-editor-body');
  const tablePosition = hoveredTable ? tablePositionOf(editor, hoveredTable.tableElement) : null;
  if (!hoveredTable || !container || tablePosition === null) return null;

  const indicatorStyle = dragState && dropIndicatorStyle(dragState, hoveredTable.tableElement, container);
  const handleProps = { editor, hoveredTable, tablePosition, container, onOpenLineMenu };
  const followDrag = (axis: TableAxis, slot: number | null) => setDragState(slot === null ? null : { axis, slot });
  return (
    <>
      <TableLineHandle axis="row" {...handleProps} onDragSlot={followDrag} />
      <TableLineHandle axis="column" {...handleProps} onDragSlot={followDrag} />
      <TableEdgeButtons editor={editor} tableElement={hoveredTable.tableElement} tablePosition={tablePosition} container={container} />
      {dragState && indicatorStyle && <div className={`table-drop-indicator table-drop-indicator--${dragState.axis}`} style={indicatorStyle} />}
    </>
  );
}

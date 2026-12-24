// The grip handle beside the hovered row (on its left) or above the hovered column, as in Notion.
// Clicking it selects the whole row or column and opens its menu; dragging it moves the line.

import type { Editor } from '@tiptap/core';
import type { CSSProperties } from 'react';
import { GripIcon } from '../../components';
import { dropIndexFor, startLineDrag } from './lineDrag';
import { boxWithin, lineIndexOf, TABLE_CONTROL_CLASS, visibleTableBox } from './tableDom';
import { moveLineTo } from './tableLines';
import { selectLines, type TableAxis } from './tableSelection';
import type { HoveredTable } from './useHoveredTable';

const HANDLE_THICKNESS = 16;

export type OpenLineMenu = (editor: Editor, axis: TableAxis, pointerX: number, pointerY: number) => void;

interface TableLineHandleProps {
  editor: Editor;
  axis: TableAxis;
  hoveredTable: HoveredTable;
  tablePosition: number;
  container: HTMLElement;
  onOpenLineMenu: OpenLineMenu;
  onDragSlot: (axis: TableAxis, slot: number | null) => void;
}

function handleStyle(axis: TableAxis, { tableElement, cellElement }: HoveredTable, container: HTMLElement): CSSProperties {
  const tableBox = visibleTableBox(tableElement, container);
  if (axis === 'row') {
    const rowBox = boxWithin(cellElement.parentElement ?? cellElement, container);
    return { top: rowBox.top, left: tableBox.left - HANDLE_THICKNESS, width: HANDLE_THICKNESS, height: rowBox.height };
  }
  const cellBox = boxWithin(cellElement, container);
  return { top: tableBox.top - HANDLE_THICKNESS, left: cellBox.left, width: cellBox.width, height: HANDLE_THICKNESS };
}

export function TableLineHandle({ editor, axis, hoveredTable, tablePosition, container, onOpenLineMenu, onDragSlot }: TableLineHandleProps) {
  const lineIndex = lineIndexOf(hoveredTable.cellElement, axis);
  const label = axis === 'row' ? 'Row options' : 'Column options';

  const openMenu = (handleElement: HTMLElement) => {
    selectLines(editor, tablePosition, axis, lineIndex, lineIndex + 1);
    const handleRect = handleElement.getBoundingClientRect();
    onOpenLineMenu(editor, axis, handleRect.right, handleRect.bottom);
  };
  const drop = (slot: number) => {
    const targetIndex = dropIndexFor(lineIndex, slot);
    if (targetIndex !== lineIndex) moveLineTo(editor, tablePosition, axis, lineIndex, targetIndex);
    editor.commands.focus();
  };

  return (
    <button
      type="button"
      className={`${TABLE_CONTROL_CLASS} table-line-handle table-line-handle--${axis}`}
      aria-label={label}
      title={`${label}: click for actions, drag to move`}
      style={handleStyle(axis, hoveredTable, container)}
      tabIndex={-1}
      onPointerDown={(event) => {
        const handleElement = event.currentTarget;
        startLineDrag(event, hoveredTable.tableElement, axis, {
          onSlot: (slot) => onDragSlot(axis, slot),
          onDrop: drop,
          onClick: () => openMenu(handleElement),
        });
      }}
    >
      <GripIcon />
    </button>
  );
}

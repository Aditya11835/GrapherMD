// "+" bars along the bottom and right edges of the hovered table, which add a row or a column at the
// end, as in Obsidian and Notion. They sit outside the editable content, like the code Copy button.

import type { Editor } from '@tiptap/core';
import type { CSSProperties } from 'react';
import { PlusIcon } from '../../components';
import { TABLE_CONTROL_CLASS, visibleTableBox } from './tableDom';
import { appendColumn, appendRow } from './tableEdits';

interface EdgeButtonProps {
  edge: 'row' | 'column';
  style: CSSProperties;
  onAdd: () => void;
}

function EdgeButton({ edge, style, onAdd }: EdgeButtonProps) {
  const label = edge === 'row' ? 'Add row' : 'Add column';
  return (
    <button
      type="button"
      className={`${TABLE_CONTROL_CLASS} table-edge-button table-edge-button--${edge}`}
      aria-label={label}
      title={label}
      style={style}
      tabIndex={-1}
      // Keeps the caret where it is until the new row or column takes it.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onAdd}
    >
      <PlusIcon />
    </button>
  );
}

interface TableEdgeButtonsProps {
  editor: Editor;
  tableElement: HTMLTableElement;
  tablePosition: number;
  container: HTMLElement;
}

export function TableEdgeButtons({ editor, tableElement, tablePosition, container }: TableEdgeButtonsProps) {
  const { top, left, width, height } = visibleTableBox(tableElement, container);
  return (
    <>
      <EdgeButton edge="row" style={{ top: top + height, left, width }} onAdd={() => appendRow(editor, tablePosition)} />
      <EdgeButton edge="column" style={{ top, left: left + width, height }} onAdd={() => appendColumn(editor, tablePosition)} />
    </>
  );
}

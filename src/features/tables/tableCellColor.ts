// Cell background colors: the color of the selected cells, setting it on every selected cell (or the
// caret's cell), and opening the color menu to pick one.

import type { Editor } from '@tiptap/core';
import { openCellColorMenu } from '../text-color';

export function activeCellColor(editor: Editor): string | null {
  const background: unknown = editor.getAttributes(editor.isActive('tableHeader') ? 'tableHeader' : 'tableCell').background;
  return typeof background === 'string' ? background : null;
}

export function setCellColor(editor: Editor, color: string | null): boolean {
  return editor.chain().focus().setCellAttribute('background', color).run();
}

export function chooseCellColor(editor: Editor): void {
  const caret = editor.view.coordsAtPos(editor.state.selection.from);
  openCellColorMenu(editor, { top: caret.top, bottom: caret.bottom, left: caret.left }, {
    activeColor: activeCellColor(editor),
    apply: (color) => setCellColor(editor, color),
  });
}

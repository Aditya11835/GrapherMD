// Reading and applying the text and background color of the editor selection, resetting both to
// the default, and opening the color menu beside the selection (or for table cells).

import type { Editor } from '@tiptap/core';
import { BACKGROUND_COLOR_MARK } from './backgroundColorMark';
import type { AnchorRect } from '../../components';
import { openColorMenuRequest } from './colorMenuStore';
import { TEXT_COLOR_MARK } from './textColorMark';
import type { CellColorChoice, ColorTarget } from './types';

const MARK_NAME_BY_TARGET: Record<ColorTarget, string> = { text: TEXT_COLOR_MARK, background: BACKGROUND_COLOR_MARK };

// The selection's color, or null when it has none (a plain ==highlight== also counts as none).
export function activeColorOf(editor: Editor, target: ColorTarget): string | null {
  const markName = MARK_NAME_BY_TARGET[target];
  if (!editor.isActive(markName)) return null;
  const color: unknown = editor.getAttributes(markName).color;
  return typeof color === 'string' ? color : null;
}

// A null color returns to the default. With no selection the color applies to what is typed next,
// and typing on from colored text keeps its color.
export function applyColor(editor: Editor, target: ColorTarget, color: string | null): void {
  const markName = MARK_NAME_BY_TARGET[target];
  const chain = editor.chain().focus();
  if (color) chain.setMark(markName, { color }).run();
  else chain.unsetMark(markName).run();
}

export function hasAnyColor(editor: Editor): boolean {
  return editor.isActive(TEXT_COLOR_MARK) || editor.isActive(BACKGROUND_COLOR_MARK);
}

function hasColorInSelection(editor: Editor): boolean {
  const { empty, from, to } = editor.state.selection;
  if (empty) return activeColorOf(editor, 'text') !== null || activeColorOf(editor, 'background') !== null;
  let hasColor = false;
  editor.state.doc.nodesBetween(from, to, (node) => {
    if (node.marks.some((mark) => Object.values(MARK_NAME_BY_TARGET).includes(mark.type.name) && mark.attrs.color)) hasColor = true;
    return !hasColor;
  });
  return hasColor;
}

// Both colors go back to the default in one step: on the selection, or at the caret for what is
// typed next.
function resetColors(editor: Editor): void {
  editor.chain().focus().unsetMark(TEXT_COLOR_MARK).unsetMark(BACKGROUND_COLOR_MARK).run();
}

// The shortcut first clears a color in use, so typing can go on in default colors; pressed again
// with no color in use, it opens the menu.
export function resetColorsOrOpenMenu(editor: Editor): void {
  if (hasColorInSelection(editor)) resetColors(editor);
  else openColorMenu(editor);
}

export function openCellColorMenu(editor: Editor, anchorRect: AnchorRect, cellColor: CellColorChoice): void {
  openColorMenuRequest({ editor, anchorRect, cellColor });
}

export function openColorMenu(editor: Editor): void {
  const { from, to } = editor.state.selection;
  const startCoords = editor.view.coordsAtPos(from);
  const endCoords = editor.view.coordsAtPos(to);
  openColorMenuRequest({ editor, anchorRect: { top: startCoords.top, bottom: endCoords.bottom, left: startCoords.left } });
}

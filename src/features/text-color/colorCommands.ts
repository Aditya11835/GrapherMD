// Reading and applying the text and background color of the editor selection, and opening the
// color menu beside the selection.

import type { Editor } from '@tiptap/core';
import { BACKGROUND_COLOR_MARK } from './backgroundColorMark';
import { openColorMenuRequest } from './colorMenuStore';
import { TEXT_COLOR_MARK } from './textColorMark';
import type { ColorTarget } from './types';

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

export function openColorMenu(editor: Editor): void {
  const { from, to } = editor.state.selection;
  const startCoords = editor.view.coordsAtPos(from);
  const endCoords = editor.view.coordsAtPos(to);
  openColorMenuRequest({ editor, anchorRect: { top: startCoords.top, bottom: endCoords.bottom, left: startCoords.left } });
}

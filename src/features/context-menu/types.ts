// Types for the app's right-click menu: what it was opened on (the editor, a text field, selected
// read-only text, or a table row or column handle), the commands it lists, and the inline styles it can toggle.

import type { Editor } from '@tiptap/core';
import type { TableAxis } from '../tables';

export type TextField = HTMLInputElement | HTMLTextAreaElement;

export type ContextMenuTarget =
  | { kind: 'editor'; editor: Editor }
  | { kind: 'text-field'; field: TextField; canUndo: boolean; canRedo: boolean }
  | { kind: 'read-only' }
  | { kind: 'table-line'; editor: Editor; axis: TableAxis };

export interface ContextMenuRequest {
  target: ContextMenuTarget;
  pointerX: number;
  pointerY: number;
}

export interface MenuCommand {
  label: string;
  shortcut: string;
  isDisabled: boolean;
  isChecked?: boolean;
  run: () => void;
}

export type StyleMarkName = 'bold' | 'italic' | 'strike' | 'underline' | 'code';

export interface StyleAction {
  markName: StyleMarkName;
  label: string;
  glyph: string;
  shortcutKey: string;
  isShortcutShifted: boolean;
}

// Types for the app's right-click menu: what it was opened on (the editor, a text field, or
// selected read-only text), the commands it lists, and the inline styles it can toggle.

import type { Editor } from '@tiptap/core';

export type TextField = HTMLInputElement | HTMLTextAreaElement;

export type ContextMenuTarget =
  | { kind: 'editor'; editor: Editor }
  | { kind: 'text-field'; field: TextField; canUndo: boolean; canRedo: boolean }
  | { kind: 'read-only' };

export interface ContextMenuRequest {
  target: ContextMenuTarget;
  pointerX: number;
  pointerY: number;
}

export interface MenuCommand {
  label: string;
  shortcut: string;
  isDisabled: boolean;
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

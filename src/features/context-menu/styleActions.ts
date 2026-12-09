// The inline styles the Styles submenu offers, toggling one style, and clearing them all.

import type { Editor } from '@tiptap/core';
import type { StyleAction, StyleMarkName } from './types';

export const STYLE_ACTIONS: StyleAction[] = [
  { markName: 'bold', label: 'Bold', glyph: 'B', shortcutKey: 'B', isShortcutShifted: false },
  { markName: 'italic', label: 'Italic', glyph: 'I', shortcutKey: 'I', isShortcutShifted: false },
  { markName: 'strike', label: 'Strikethrough', glyph: 'S', shortcutKey: 'X', isShortcutShifted: true },
  { markName: 'underline', label: 'Underline', glyph: 'U', shortcutKey: 'U', isShortcutShifted: false },
  { markName: 'code', label: 'Inline code', glyph: '</>', shortcutKey: 'E', isShortcutShifted: false },
];

export function toggleStyle(editor: Editor, markName: StyleMarkName): void {
  editor.chain().focus().toggleMark(markName).run();
}

export function hasAnyStyle(editor: Editor): boolean {
  return STYLE_ACTIONS.some((action) => editor.isActive(action.markName));
}

// Links are kept: they are content rather than formatting.
export function clearFormatting(editor: Editor): void {
  const chain = editor.chain().focus();
  for (const action of STYLE_ACTIONS) chain.unsetMark(action.markName);
  chain.run();
}

// Strikethrough mark with its shortcut moved to Ctrl+Shift+X (Cmd+Shift+X on macOS).

import Strike from '@tiptap/extension-strike';

// TipTap binds strikethrough to Ctrl+Shift+S, which is Save As here, so both would run on one press.
export const Strikethrough = Strike.extend({
  addKeyboardShortcuts() {
    return { 'Mod-Shift-x': () => this.editor.commands.toggleStrike() };
  },
});

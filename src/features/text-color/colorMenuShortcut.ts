// Ctrl+Shift+H (Cmd+Shift+H on macOS) opens the color menu for the selection, or at the caret to
// pick a color for what is typed next.

import { Extension } from '@tiptap/core';
import { openColorMenu } from './colorCommands';

export const ColorMenuShortcut = Extension.create({
  name: 'colorMenuShortcut',

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-h': ({ editor }) => {
        openColorMenu(editor);
        return true;
      },
    };
  },
});

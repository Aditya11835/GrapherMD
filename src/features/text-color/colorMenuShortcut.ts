// Ctrl+Shift+H (Cmd+Shift+H on macOS) resets the text and background color to the default when
// either is in use; otherwise it opens the color menu for the selection, or at the caret to pick a
// color for what is typed next.

import { Extension } from '@tiptap/core';
import { resetColorsOrOpenMenu } from './colorCommands';

export const ColorMenuShortcut = Extension.create({
  name: 'colorMenuShortcut',

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-h': ({ editor }) => {
        resetColorsOrOpenMenu(editor);
        return true;
      },
    };
  },
});

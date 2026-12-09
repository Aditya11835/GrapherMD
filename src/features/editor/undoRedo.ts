// Undo history where both common Redo keys work everywhere: Ctrl+Shift+Z (Cmd+Shift+Z) and Ctrl+Y
// (Cmd+Y). Labels show the platform's usual one. Undo is Ctrl+Z (Cmd+Z) everywhere.

import { UndoRedo } from '@tiptap/extensions';

// Keyboards reach a WSL app through Windows, where tools such as graphics driver overlays can
// claim Ctrl+Shift shortcuts, so the second key keeps Redo available.
export const PlatformUndoRedo = UndoRedo.extend({
  addKeyboardShortcuts() {
    const redo = () => this.editor.commands.redo();
    return {
      'Mod-z': () => this.editor.commands.undo(),
      'Shift-Mod-z': redo,
      'Mod-y': redo,
    };
  },
});

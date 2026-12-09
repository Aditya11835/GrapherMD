// TipTap extension that opens the app's right-click menu in the editor (pointer or menu key),
// in place of the platform's own menu.

import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { openContextMenu } from './contextMenuStore';

const contextMenuTriggerKey = new PluginKey('contextMenuTrigger');

// The menu key and Shift+F10 report no pointer position, so the menu opens at the selection's end.
function menuPointFor(view: EditorView, event: MouseEvent): { pointerX: number; pointerY: number } {
  const isFromKeyboard = event.clientX === 0 && event.clientY === 0;
  if (!isFromKeyboard) return { pointerX: event.clientX, pointerY: event.clientY };
  const selectionEnd = view.coordsAtPos(view.state.selection.to);
  return { pointerX: selectionEnd.left, pointerY: selectionEnd.bottom };
}

export const ContextMenuTrigger = Extension.create({
  name: 'contextMenuTrigger',

  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin({
        key: contextMenuTriggerKey,
        props: {
          handleDOMEvents: {
            contextmenu: (view, event) => {
              event.preventDefault();
              openContextMenu({ target: { kind: 'editor', editor }, ...menuPointFor(view, event) });
              return true;
            },
          },
        },
      }),
    ];
  },
});

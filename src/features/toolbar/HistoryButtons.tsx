// Undo and redo buttons for the active tab's editor, enabled only when there is something to undo
// or redo.

import { useEditorState } from '@tiptap/react';
import { IconButton, redoShortcutLabel, RedoIcon, shortcutLabel, UndoIcon } from '../../components';
import { useActiveEditor } from '../editor';

export function HistoryButtons() {
  const editor = useActiveEditor();
  // Re-renders only when undo or redo availability flips, not on every keystroke.
  const { canUndo, canRedo } = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      canUndo: currentEditor?.can().undo() ?? false,
      canRedo: currentEditor?.can().redo() ?? false,
    }),
  }) ?? { canUndo: false, canRedo: false };

  return (
    <>
      <IconButton label={`Undo (${shortcutLabel('Z')})`} disabled={!canUndo} onClick={() => editor?.chain().focus().undo().run()}>
        <UndoIcon />
      </IconButton>
      <IconButton label={`Redo (${redoShortcutLabel()})`} disabled={!canRedo} onClick={() => editor?.chain().focus().redo().run()}>
        <RedoIcon />
      </IconButton>
    </>
  );
}

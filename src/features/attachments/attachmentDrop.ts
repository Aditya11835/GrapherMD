// TipTap extension that takes files pasted or dropped onto the page and stores them as attachments.
// A paste that also carries text (Word and spreadsheet copies include a picture of the selection)
// stays a text paste.

import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { insertIncomingFiles } from './attachmentCommands';
import type { AttachmentEnvironment } from './types';

const attachmentDropKey = new PluginKey('attachmentDrop');

function filesOf(transfer: DataTransfer | null): File[] {
  return transfer ? Array.from(transfer.files) : [];
}

function hasText(transfer: DataTransfer): boolean {
  return transfer.getData('text/plain').trim().length > 0;
}

export const AttachmentDrop = Extension.create<AttachmentEnvironment>({
  name: 'attachmentDrop',

  addOptions() {
    return { getSourceFilePath: () => '', getAttachmentLocation: () => null };
  },

  addProseMirrorPlugins() {
    const { editor, options: environment } = this;
    return [
      new Plugin({
        key: attachmentDropKey,
        props: {
          handlePaste: (_view, event) => {
            const transfer = event.clipboardData;
            if (!transfer || hasText(transfer)) return false;
            return insertIncomingFiles(editor, filesOf(transfer), environment, null);
          },
          handleDrop: (view, event, _slice, isMove) => {
            const files = filesOf(event.dataTransfer);
            if (isMove || files.length === 0) return false;
            event.preventDefault();
            const dropPosition = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? null;
            return insertIncomingFiles(editor, files, environment, dropPosition ?? view.state.selection.from);
          },
        },
      }),
    ];
  },
});

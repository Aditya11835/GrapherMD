// The two ways attachments arrive: picked in the system file dialog (the slash menu's Image and File),
// or pasted and dropped onto the page. Each stores the files in the vault, then inserts them.

import type { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { fileSystem, type AttachmentPickerKind } from '../../adapters';
import { notify, notifyError } from '../notifications';
import { insertAttachments } from './attachmentInsertion';
import { storeIncomingFile, storePickedFile } from './attachmentStorage';
import type { AttachmentEnvironment, AttachmentLocation, StoredAttachment } from './types';

const OUTSIDE_VAULT_MESSAGE = 'Images and files can only be added to pages in a vault.';

async function storeAll<Source>(sources: Source[], store: (source: Source) => Promise<StoredAttachment>): Promise<StoredAttachment[]> {
  const stored: StoredAttachment[] = [];
  for (const source of sources) stored.push(await store(source));
  return stored;
}

export async function pickAndInsertAttachments(editor: Editor, kind: AttachmentPickerKind, environment: AttachmentEnvironment): Promise<void> {
  const location = environment.getAttachmentLocation();
  if (!location) {
    notify(OUTSIDE_VAULT_MESSAGE, 'error');
    return;
  }
  try {
    const pickedPaths = await fileSystem.showOpenAttachmentDialog(kind);
    if (pickedPaths.length === 0 || editor.isDestroyed) {
      if (!editor.isDestroyed) editor.commands.focus();
      return;
    }
    const stored = await storeAll(pickedPaths, (pickedPath) => storePickedFile(pickedPath, location));
    insertAttachments(editor, stored, environment.getSourceFilePath());
  } catch (error) {
    notifyError(error, kind === 'image' ? 'Could not add the image.' : 'Could not attach the file.');
  }
}

async function storeAndInsertIncoming(editor: Editor, files: File[], location: AttachmentLocation, environment: AttachmentEnvironment, isFromClipboard: boolean): Promise<void> {
  try {
    const stored = await storeAll(files, (file) => storeIncomingFile(file, location, isFromClipboard));
    insertAttachments(editor, stored, environment.getSourceFilePath());
  } catch (error) {
    notifyError(error, 'Could not add the file.');
  }
}

// Returns true when the files were taken, so the editor does not also handle the event.
export function insertIncomingFiles(editor: Editor, files: File[], environment: AttachmentEnvironment, dropPosition: number | null): boolean {
  if (files.length === 0) return false;
  const location = environment.getAttachmentLocation();
  if (!location) {
    notify(OUTSIDE_VAULT_MESSAGE, 'error');
    return true;
  }
  if (dropPosition !== null) {
    const { doc } = editor.state;
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(doc.resolve(Math.min(dropPosition, doc.content.size)))));
  }
  void storeAndInsertIncoming(editor, files, location, environment, dropPosition === null);
  return true;
}

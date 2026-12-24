// Stores attachments in the vault: a picked file is copied into the attachments folder (or linked
// where it is when it already lives in the vault), and a pasted or dropped file is written there.
// Names never overwrite: "photo.png" becomes "photo 2.png" when taken.

import { fileSystem } from '../../adapters';
import { isImageFileName, numberedFileName, pastedImageFileName, safeAttachmentFileName } from '../../core/attachmentFiles';
import { getBaseName, isPathInside, joinPath, toPosixPath } from '../../core/paths';
import type { AttachmentLocation, StoredAttachment } from './types';

const GENERIC_CLIPBOARD_NAME = /^image\.[a-z0-9]+$/i;
const IMAGE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
  'image/bmp': '.bmp',
};

async function freeAttachmentPath(folderPath: string, fileName: string): Promise<string> {
  for (let copyNumber = 1; ; copyNumber += 1) {
    const candidatePath = joinPath(folderPath, numberedFileName(fileName, copyNumber));
    if (!(await fileSystem.pathExists(candidatePath))) return candidatePath;
  }
}

export async function storePickedFile(pickedPath: string, location: AttachmentLocation): Promise<StoredAttachment> {
  const pickedName = getBaseName(toPosixPath(pickedPath));
  if (isPathInside(location.vaultRootPath, pickedPath)) return { filePath: toPosixPath(pickedPath), fileName: pickedName };
  const targetPath = await freeAttachmentPath(location.folderPath, safeAttachmentFileName(pickedName));
  await fileSystem.copyPath(pickedPath, targetPath);
  return { filePath: targetPath, fileName: getBaseName(targetPath) };
}

function incomingFileName(file: File, isFromClipboard: boolean): string {
  const mimeExtension = IMAGE_EXTENSION_BY_MIME_TYPE[file.type];
  const isGenericClipboardImage = isFromClipboard && (!file.name || GENERIC_CLIPBOARD_NAME.test(file.name));
  if (mimeExtension && isGenericClipboardImage) return pastedImageFileName(new Date(), mimeExtension);
  if (!file.name) return mimeExtension ? pastedImageFileName(new Date(), mimeExtension) : 'Attachment';
  return mimeExtension && !isImageFileName(file.name) ? `${file.name}${mimeExtension}` : file.name;
}

export async function storeIncomingFile(file: File, location: AttachmentLocation, isFromClipboard: boolean): Promise<StoredAttachment> {
  const targetPath = await freeAttachmentPath(location.folderPath, safeAttachmentFileName(incomingFileName(file, isFromClipboard)));
  await fileSystem.writeBinaryFile(targetPath, new Uint8Array(await file.arrayBuffer()));
  return { filePath: targetPath, fileName: getBaseName(targetPath) };
}

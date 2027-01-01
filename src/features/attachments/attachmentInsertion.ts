// Puts stored attachments into the page: images as image blocks and other files as file blocks, on
// the caret's empty line or below its block. Table cells hold one line of Markdown, so there images
// go in inline and files become links.

import type { Editor, JSONContent } from '@tiptap/core';
import { isImageFileName, splitFileName } from '../../core/attachmentFiles';
import { blockInsertRange } from '../../core/blockInsertion';
import { emitLocalChangeToSync } from '../../core/localChangeEvents';
import { linkHrefBetween } from '../../core/linkPaths';
import { notify } from '../notifications';
import { FILE_ATTACHMENT_NODE, IMAGE_NODE, INLINE_IMAGE_NODE, type StoredAttachment } from './types';

interface LinkedAttachment {
  href: string;
  fileName: string;
  isImage: boolean;
}

function blockContentFor({ href, fileName, isImage }: LinkedAttachment): JSONContent {
  if (isImage) return { type: IMAGE_NODE, attrs: { src: href, alt: splitFileName(fileName).stem } };
  return { type: FILE_ATTACHMENT_NODE, attrs: { href, name: fileName } };
}

function inlineContentFor({ href, fileName, isImage }: LinkedAttachment): JSONContent {
  if (isImage) return { type: INLINE_IMAGE_NODE, attrs: { src: href, alt: splitFileName(fileName).stem } };
  return { type: 'text', text: fileName, marks: [{ type: 'link', attrs: { href } }] };
}

function insertBlocks(editor: Editor, blocks: JSONContent[]): void {
  const { from, to, isAtDocumentEnd } = blockInsertRange(editor.state);
  const content = isAtDocumentEnd ? [...blocks, { type: 'paragraph' }] : blocks;
  editor.chain().focus().insertContentAt({ from, to }, content).run();
}

function isInTableCell(editor: Editor): boolean {
  return editor.isActive('tableCell') || editor.isActive('tableHeader');
}

export function insertAttachments(editor: Editor, attachments: StoredAttachment[], sourceFilePath: string): void {
  const linked: LinkedAttachment[] = [];
  for (const { filePath, fileName } of attachments) {
    const href = linkHrefBetween(sourceFilePath, filePath);
    if (href) linked.push({ href, fileName, isImage: isImageFileName(fileName) });
  }
  if (linked.length < attachments.length) notify('A file on another drive cannot be linked from this page.', 'error');
  if (linked.length === 0 || editor.isDestroyed) return;
  if (isInTableCell(editor)) {
    editor.chain().focus().insertContent(linked.flatMap((attachment) => [inlineContentFor(attachment), { type: 'text', text: ' ' }])).run();
  } else {
    insertBlocks(editor, linked.map(blockContentFor));
  }
  emitLocalChangeToSync();
}

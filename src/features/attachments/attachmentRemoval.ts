// Notices when an edit removes an image or file block from the page, so sync can send the change.
// The stored file stays in the vault; only the page changes.

import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { emitLocalChangeToSync } from '../../core/localChangeEvents';
import { FILE_ATTACHMENT_NODE, IMAGE_NODE, INLINE_IMAGE_NODE } from './types';

const ATTACHMENT_NODE_NAMES = new Set([IMAGE_NODE, INLINE_IMAGE_NODE, FILE_ATTACHMENT_NODE]);

function countAttachments(doc: ProseMirrorNode): number {
  let attachmentCount = 0;
  doc.descendants((node) => {
    if (ATTACHMENT_NODE_NAMES.has(node.type.name)) attachmentCount += 1;
  });
  return attachmentCount;
}

// A cheap first check: only edits that replaced a range holding an attachment can remove one.
function touchesAttachment(transaction: Transaction): boolean {
  return transaction.steps.some((step, stepIndex) => {
    const docBeforeStep = transaction.docs[stepIndex];
    let hasAttachment = false;
    step.getMap().forEach((oldStart, oldEnd) => {
      if (oldEnd <= oldStart || hasAttachment) return;
      docBeforeStep.nodesBetween(oldStart, oldEnd, (node) => {
        if (ATTACHMENT_NODE_NAMES.has(node.type.name)) hasAttachment = true;
        return !hasAttachment;
      });
    });
    return hasAttachment;
  });
}

function removesAttachment(transaction: Transaction): boolean {
  if (!transaction.docChanged || transaction.getMeta('preventUpdate')) return false;
  if (!touchesAttachment(transaction)) return false;
  return countAttachments(transaction.doc) < countAttachments(transaction.before);
}

export const AttachmentRemovalWatch = Extension.create({
  name: 'attachmentRemovalWatch',
  onTransaction({ transaction }) {
    if (removesAttachment(transaction)) emitLocalChangeToSync();
  },
});

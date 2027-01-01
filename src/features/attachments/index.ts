// Public API of the attachments feature: the editor extensions for images and attached files (with
// the paragraph node that reads them from Markdown), the picker command used by the slash menu, and
// the node attributes that hold links.

import type { AnyExtension } from '@tiptap/core';
import { AttachmentDrop } from './attachmentDrop';
import { AttachmentParagraph } from './attachmentParagraph';
import { AttachmentRemovalWatch } from './attachmentRemoval';
import { FileAttachment } from './fileAttachmentNode';
import { ImageBlock, InlineImage } from './imageNodes';
import { FILE_ATTACHMENT_NODE, IMAGE_NODE, INLINE_IMAGE_NODE, type AttachmentEnvironment, type AttachmentLinkAttributes } from './types';
import './attachments.css';

// Includes the paragraph node, so StarterKit's own paragraph must be turned off.
export function createAttachmentExtensions(environment: AttachmentEnvironment): AnyExtension[] {
  const nodeOptions = { getSourceFilePath: environment.getSourceFilePath };
  return [
    AttachmentParagraph,
    ImageBlock.configure(nodeOptions),
    InlineImage.configure(nodeOptions),
    FileAttachment.configure(nodeOptions),
    AttachmentDrop.configure(environment),
    AttachmentRemovalWatch,
  ];
}

export const ATTACHMENT_LINK_ATTRIBUTES: Readonly<Record<string, AttachmentLinkAttributes>> = {
  [IMAGE_NODE]: { hrefAttribute: 'src', labelAttribute: 'alt' },
  [INLINE_IMAGE_NODE]: { hrefAttribute: 'src', labelAttribute: 'alt' },
  [FILE_ATTACHMENT_NODE]: { hrefAttribute: 'href', labelAttribute: 'name' },
};

export { pickAndInsertAttachments } from './attachmentCommands';
export type { AttachmentEnvironment, AttachmentLocation } from './types';

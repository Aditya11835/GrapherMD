// File attachment block: a card for an attached file that opens it in the system's default app. Saved
// as a plain link on its own line, [report.pdf](attachments/report.pdf), which any Markdown app reads.

import { Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { linkMarkdown } from '../../core/imageMarkdown';
import { FileAttachmentView } from './FileAttachmentView';
import { FILE_ATTACHMENT_NODE, type AttachmentNodeOptions } from './types';

const textAttribute = (value: unknown) => (typeof value === 'string' ? value : '');

export const FileAttachment = Node.create<AttachmentNodeOptions>({
  name: FILE_ATTACHMENT_NODE,
  group: 'block',
  atom: true,
  draggable: true,

  addOptions() {
    return { getSourceFilePath: () => '' };
  },

  addAttributes() {
    return {
      href: { default: '', parseHTML: (element) => element.getAttribute('data-href') ?? '' },
      name: { default: '', parseHTML: (element) => element.getAttribute('data-name') ?? '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-file-attachment]' }];
  },

  // The inner link keeps the file reachable when the block is copied into another app.
  renderHTML({ node }) {
    const href = textAttribute(node.attrs.href);
    const name = textAttribute(node.attrs.name);
    return ['div', { 'data-file-attachment': '', 'data-href': href, 'data-name': name }, ['a', { href }, name]];
  },

  // Parsed from Markdown by the attachment paragraph, which sees the whole line.
  renderMarkdown: (node) => linkMarkdown(textAttribute(node.attrs?.name), textAttribute(node.attrs?.href)),

  addNodeView() {
    return ReactNodeViewRenderer(FileAttachmentView);
  },
});

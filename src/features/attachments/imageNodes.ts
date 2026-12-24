// Image nodes. An image on its own line is an image block that can be resized; an image inside a line
// of text (or a list item or table cell) stays inline. Both are saved as ![alt|width](src).

import { mergeAttributes, Node, type JSONContent, type MarkdownToken } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { imageMarkdown, parseImageAlt } from '../../core/imageMarkdown';
import { ImageBlockView } from './ImageBlockView';
import { InlineImageView } from './InlineImageView';
import { IMAGE_NODE, INLINE_IMAGE_NODE, type AttachmentNodeOptions } from './types';

function positiveNumberOrNull(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
}

const imageAttributes = () => ({
  src: { default: null },
  alt: { default: null },
  title: { default: null },
  width: {
    default: null,
    parseHTML: (element: HTMLElement) => positiveNumberOrNull(element.getAttribute('width')),
    renderHTML: (attributes: Record<string, unknown>) => (attributes.width ? { width: attributes.width } : {}),
  },
});

const textAttribute = (value: unknown) => (typeof value === 'string' ? value : '');

function renderImageMarkdown(node: JSONContent): string {
  const attributes = node.attrs ?? {};
  return imageMarkdown({
    src: textAttribute(attributes.src),
    alt: textAttribute(attributes.alt),
    title: textAttribute(attributes.title),
    width: positiveNumberOrNull(attributes.width),
  });
}

// Marked reads ![alt|320](src "title") as an image token with the width still inside the alt text.
export function imageAttributesFromToken(token: MarkdownToken): Record<string, unknown> {
  const { alt, width } = parseImageAlt(textAttribute(token.text));
  return { src: textAttribute(token.href), alt, width, title: textAttribute(token.title) || null };
}

const nodeViewOptions = (): AttachmentNodeOptions => ({ getSourceFilePath: () => '' });

export const ImageBlock = Node.create<AttachmentNodeOptions>({
  name: IMAGE_NODE,
  group: 'block',
  atom: true,
  draggable: true,

  addOptions: nodeViewOptions,
  addAttributes: imageAttributes,

  parseHTML() {
    return [{ tag: 'img[src]:not([src^="data:"])' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', HTMLAttributes];
  },

  // Parsed from Markdown by the attachment paragraph, which sees the whole line.
  renderMarkdown: renderImageMarkdown,

  addNodeView() {
    return ReactNodeViewRenderer(ImageBlockView);
  },
});

export const InlineImage = Node.create<AttachmentNodeOptions>({
  name: INLINE_IMAGE_NODE,
  group: 'inline',
  inline: true,
  atom: true,
  draggable: true,

  addOptions: nodeViewOptions,
  addAttributes: imageAttributes,

  parseHTML() {
    return [{ tag: 'img[data-inline-image]', priority: 60 }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes({ 'data-inline-image': '' }, HTMLAttributes)];
  },

  markdownTokenName: 'image',
  parseMarkdown: (token, helpers) => helpers.createNode(INLINE_IMAGE_NODE, imageAttributesFromToken(token)),
  renderMarkdown: renderImageMarkdown,

  addNodeView() {
    return ReactNodeViewRenderer(InlineImageView, { as: 'span' });
  },
});

// The paragraph node, extended to read attachment blocks from Markdown. A paragraph that holds nothing
// but one image becomes an image block, and one that holds nothing but a plain link to a local file
// that is not a page becomes a file block. Every other paragraph is read as usual.

import type { JSONContent, MarkdownParseHelpers, MarkdownToken } from '@tiptap/core';
import Paragraph from '@tiptap/extension-paragraph';
import { isAttachmentHref } from '../../core/attachmentFiles';
import { imageAttributesFromToken } from './imageNodes';
import { FILE_ATTACHMENT_NODE, IMAGE_NODE } from './types';

const PLAIN_TEXT_TOKEN_TYPES = new Set(['text', 'escape']);

function isBlankText(token: MarkdownToken): boolean {
  return token.type === 'text' && !(token.raw ?? '').trim();
}

function plainLinkLabel(linkToken: MarkdownToken): string | null {
  const labelTokens = linkToken.tokens ?? [];
  if (!labelTokens.every((token) => PLAIN_TEXT_TOKEN_TYPES.has(token.type ?? ''))) return null;
  return labelTokens.map((token) => token.text ?? '').join('');
}

function standaloneBlockFor(token: MarkdownToken, helpers: MarkdownParseHelpers): JSONContent | null {
  if (token.type === 'image') return helpers.createNode(IMAGE_NODE, imageAttributesFromToken(token));
  if (token.type !== 'link' || typeof token.href !== 'string' || !isAttachmentHref(token.href)) return null;
  const label = plainLinkLabel(token);
  return label === null ? null : helpers.createNode(FILE_ATTACHMENT_NODE, { href: token.href, name: label });
}

function standaloneAttachmentOf(paragraphToken: MarkdownToken, helpers: MarkdownParseHelpers): JSONContent | null {
  const contentTokens = (paragraphToken.tokens ?? []).filter((inlineToken) => !isBlankText(inlineToken));
  const onlyToken = contentTokens.length === 1 ? contentTokens[0] : undefined;
  return onlyToken ? standaloneBlockFor(onlyToken, helpers) : null;
}

export const AttachmentParagraph = Paragraph.extend({
  parseMarkdown(token, helpers) {
    const attachmentBlock = standaloneAttachmentOf(token, helpers);
    if (attachmentBlock) return attachmentBlock;
    return this.parent ? this.parent(token, helpers) : { type: 'paragraph', content: helpers.parseInline(token.tokens ?? []) };
  },
});

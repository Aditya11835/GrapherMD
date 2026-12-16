// Text color mark. Saved in Markdown as <span style="color: #rrggbb">text</span>, which other
// Markdown apps also show; the text inside keeps its own Markdown styles.

import { Mark, type MarkdownToken } from '@tiptap/core';
import { normalizeCssColor } from '../../core/colors';
import { matchInlineHtmlElement, readStyleProperty } from '../../core/inlineHtmlElement';

export const TEXT_COLOR_MARK = 'textColor';
const SPAN_START = /<span\b/i;

function textColorToken(markdown: string, lexer: { inlineTokens: (src: string) => MarkdownToken[] }): MarkdownToken | undefined {
  const element = matchInlineHtmlElement(markdown, 'span');
  if (!element?.innerMarkdown) return undefined;
  const color = normalizeCssColor(readStyleProperty(element.style, 'color') ?? '');
  if (!color) return undefined;
  return { type: TEXT_COLOR_MARK, raw: element.raw, color, tokens: lexer.inlineTokens(element.innerMarkdown) };
}

export const TextColor = Mark.create({
  name: TEXT_COLOR_MARK,

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => normalizeCssColor(element.getAttribute('data-text-color') ?? ''),
        renderHTML: (attributes) => {
          const color = typeof attributes.color === 'string' ? attributes.color : null;
          return color ? { 'data-text-color': color, style: `color: ${color}` } : {};
        },
      },
    };
  },

  // Only the editor's own spans, so text pasted from web pages does not bring the page's colors along.
  parseHTML() {
    return [{ tag: 'span[data-text-color]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0];
  },

  parseMarkdown: (token, helpers) => helpers.applyMark(TEXT_COLOR_MARK, helpers.parseInline(token.tokens ?? []), { color: token.color }),

  renderMarkdown: (node, helpers) => `<span style="color: ${node.attrs?.color}">${helpers.renderChildren(node)}</span>`,

  markdownTokenizer: {
    name: TEXT_COLOR_MARK,
    level: 'inline',
    start: (markdown) => markdown.search(SPAN_START),
    tokenize: (markdown, _tokens, lexer) => textColorToken(markdown, lexer),
  },
});

// Background color (highlight) mark. A plain highlight is saved as ==text==; a colored one as
// <mark style="background-color: #rrggbb">text</mark>. The editor picks dark or light ink for
// readable text on any background.

import { type MarkdownToken } from '@tiptap/core';
import Highlight from '@tiptap/extension-highlight';
import { normalizeCssColor, readableInkOn } from '../../core/colors';
import { matchInlineHtmlElement, readStyleProperty } from '../../core/inlineHtmlElement';

export const BACKGROUND_COLOR_MARK = 'highlight';
// Delimiters hug the text, like ~~strike~~.
const EQUALS_HIGHLIGHT = /^==(?!\s)([^=]*[^=\s])==/;
const HIGHLIGHT_START = /==|<mark\b/i;

type InlineLexer = { inlineTokens: (src: string) => MarkdownToken[] };

function markElementToken(markdown: string, lexer: InlineLexer): MarkdownToken | undefined {
  const element = matchInlineHtmlElement(markdown, 'mark');
  if (!element?.innerMarkdown) return undefined;
  const backgroundValue = readStyleProperty(element.style, 'background-color') ?? readStyleProperty(element.style, 'background');
  const color = backgroundValue ? normalizeCssColor(backgroundValue) : null;
  return { type: BACKGROUND_COLOR_MARK, raw: element.raw, color, tokens: lexer.inlineTokens(element.innerMarkdown) };
}

function highlightToken(markdown: string, lexer: InlineLexer): MarkdownToken | undefined {
  const equalsMatch = EQUALS_HIGHLIGHT.exec(markdown);
  if (equalsMatch?.[1]) return { type: BACKGROUND_COLOR_MARK, raw: equalsMatch[0], color: null, tokens: lexer.inlineTokens(equalsMatch[1]) };
  return markElementToken(markdown, lexer);
}

function backgroundAttributes(color: unknown): Record<string, string> {
  if (typeof color !== 'string') return {};
  const ink = readableInkOn(color);
  return { 'data-color': color, style: `background-color: ${color}`, ...(ink ? { 'data-ink': ink } : {}) };
}

export const BackgroundColor = Highlight.extend({
  // Ctrl+Shift+H opens the color menu instead of toggling a plain highlight (see colorMenuShortcut.ts).
  addKeyboardShortcuts: () => ({}),

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => normalizeCssColor(element.getAttribute('data-color') ?? element.style.backgroundColor),
        renderHTML: (attributes) => backgroundAttributes(attributes.color),
      },
    };
  },

  parseMarkdown: (token, helpers) => {
    const content = helpers.parseInline(token.tokens ?? []);
    return helpers.applyMark(BACKGROUND_COLOR_MARK, content, token.color ? { color: token.color } : undefined);
  },

  renderMarkdown: (node, helpers) => {
    const color = node.attrs?.color;
    const content = helpers.renderChildren(node);
    return color ? `<mark style="background-color: ${color}">${content}</mark>` : `==${content}==`;
  },

  markdownTokenizer: {
    name: BACKGROUND_COLOR_MARK,
    level: 'inline',
    start: (markdown) => markdown.search(HIGHLIGHT_START),
    tokenize: (markdown, _tokens, lexer) => highlightToken(markdown, lexer),
  },
});

// Keeps "\$" from a file escaped when the page is saved again. TipTap's Markdown writer does not
// escape "$", so without this "\$x$" would come back as "$x$" and turn into math on the next load.
// The escaped dollar is a "$" carrying this invisible mark, which writes the backslash back.

import { Mark } from '@tiptap/core';

const ESCAPED_DOLLAR_MARK = 'escapedDollar';
const ESCAPED_DOLLAR = '\\$';

export const EscapedDollar = Mark.create({
  name: ESCAPED_DOLLAR_MARK,
  // Text typed next to the escaped dollar is ordinary text.
  inclusive: false,
  excludes: '',

  parseHTML() {
    return [{ tag: 'span[data-escaped-dollar]' }];
  },

  renderHTML() {
    return ['span', { 'data-escaped-dollar': '' }, 0];
  },

  parseMarkdown: (_token, helpers) => helpers.applyMark(ESCAPED_DOLLAR_MARK, [helpers.createTextNode('$')]),

  renderMarkdown: (node, helpers) => `\\${helpers.renderChildren(node)}`,

  markdownTokenizer: {
    name: ESCAPED_DOLLAR_MARK,
    level: 'inline',
    start: (markdown) => markdown.indexOf(ESCAPED_DOLLAR),
    tokenize: (markdown) => (markdown.startsWith(ESCAPED_DOLLAR) ? { type: ESCAPED_DOLLAR_MARK, raw: ESCAPED_DOLLAR } : undefined),
  },
});

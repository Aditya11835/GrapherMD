// Inline ($...$) and display ($$...$$) math nodes rendered with KaTeX. The Markdown tokenizers
// follow Pandoc's rules so prices such as "$5 and $10" stay text, and copied math keeps its TeX.
// Typing shortcuts live in mathInputRules.ts, so the package's own input rules are turned off.

import { BlockMath, InlineMath } from '@tiptap/extension-mathematics';
import type { KatexOptions } from 'katex';
import 'katex/dist/katex.min.css';
import { findBlockMathStart, findInlineMathStart, matchBlockMath, matchInlineMath } from '../../core/mathSyntax';

export const INLINE_MATH_NODE = 'inlineMath';
export const BLOCK_MATH_NODE = 'blockMath';

// Unfinished TeX shows KaTeX's error text in place instead of leaving the node blank.
const KATEX_OPTIONS: KatexOptions = { throwOnError: false };

function latexOf(attributes: Record<string, unknown>): string {
  return typeof attributes.latex === 'string' ? attributes.latex : '';
}

export const InlineMathNode = InlineMath.extend({
  addInputRules: () => [],
  renderText: ({ node }) => `$${latexOf(node.attrs)}$`,
  markdownTokenizer: {
    name: INLINE_MATH_NODE,
    level: 'inline',
    start: findInlineMathStart,
    tokenize: (markdown) => {
      const match = matchInlineMath(markdown);
      return match ? { type: INLINE_MATH_NODE, raw: match.raw, latex: match.latex } : undefined;
    },
  },
}).configure({ katexOptions: KATEX_OPTIONS });

export const BlockMathNode = BlockMath.extend({
  addInputRules: () => [],
  renderText: ({ node }) => `$$\n${latexOf(node.attrs)}\n$$`,
  markdownTokenizer: {
    name: BLOCK_MATH_NODE,
    level: 'block',
    start: findBlockMathStart,
    tokenize: (markdown) => {
      const match = matchBlockMath(markdown);
      return match ? { type: BLOCK_MATH_NODE, raw: match.raw, latex: match.latex } : undefined;
    },
  },
}).configure({ katexOptions: { ...KATEX_OPTIONS, displayMode: true } });

// Typing shortcuts for math: closing "$x$" makes inline math, and "$$x$$" makes a display block when
// it fills the paragraph (inline math otherwise). "$5 and $" stays text because math may not end
// in a space.

import { InputRule, type InputRuleMatch } from '@tiptap/core';
import type { NodeType } from '@tiptap/pm/model';

// The group before the opening $ keeps "$$" and "\$" from starting inline math; it is not replaced.
const TYPED_INLINE_MATH = /(^|[^$\\])\$(?![\s$])([^$]*?[^\s$\\])\$$/;
const TYPED_DOUBLE_DOLLAR_MATH = /(^|[^$\\])\$\$(?![\s$])([^$]*?[^\s$\\])\$\$$/;

function finderFor(pattern: RegExp): (text: string) => InputRuleMatch | null {
  return (text) => {
    const match = pattern.exec(text);
    if (!match) return null;
    const prefixLength = match[1]?.length ?? 0;
    return { index: match.index + prefixLength, text: match[0].slice(prefixLength), data: { latex: match[2] } };
  };
}

export function inlineMathInputRule(inlineMathType: NodeType): InputRule {
  return new InputRule({
    find: finderFor(TYPED_INLINE_MATH),
    handler: ({ state, range, match }) => {
      const latex = match.data?.latex;
      if (typeof latex !== 'string') return null;
      state.tr.replaceWith(range.from, range.to, inlineMathType.create({ latex }));
    },
  });
}

export function doubleDollarMathInputRule(inlineMathType: NodeType, blockMathType: NodeType): InputRule {
  return new InputRule({
    find: finderFor(TYPED_DOUBLE_DOLLAR_MATH),
    handler: ({ state, range, match }) => {
      const latex = match.data?.latex;
      if (typeof latex !== 'string') return null;
      const { tr } = state;
      const $from = state.doc.resolve(range.from);
      const fillsParagraph = $from.parent.type.name === 'paragraph' && range.from === $from.start() && range.to === $from.end();
      const canBecomeBlock = fillsParagraph && $from.node(-1).canReplaceWith($from.index(-1), $from.indexAfter(-1), blockMathType);
      if (canBecomeBlock) tr.replaceWith($from.before(), $from.after(), blockMathType.create({ latex }));
      else tr.replaceWith(range.from, range.to, inlineMathType.create({ latex }));
    },
  });
}

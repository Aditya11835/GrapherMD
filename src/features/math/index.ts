// Public API of the math feature.

import type { AnyExtension } from '@tiptap/core';
import { EscapedDollar } from './escapedDollar';
import { MathEditing } from './mathEditing';
import { BlockMathNode, InlineMathNode } from './mathNodes';

export const MATH_EXTENSIONS: AnyExtension[] = [InlineMathNode, BlockMathNode, MathEditing, EscapedDollar];

export { MathEditor } from './MathEditor';
export { startMathInsertion } from './mathActions';

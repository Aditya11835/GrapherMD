// Ways into the math editor from the page: clicking a formula, Enter on a selected formula, and
// "$$" then Enter on an empty line, which starts a display block. Also adds the typing shortcuts.

import { Extension, type Editor } from '@tiptap/core';
import { NodeSelection, Plugin, PluginKey } from '@tiptap/pm/state';
import { editMathAt, isMathNodeName, startMathInsertion } from './mathActions';
import { doubleDollarMathInputRule, inlineMathInputRule } from './mathInputRules';
import { BLOCK_MATH_NODE, INLINE_MATH_NODE } from './mathNodes';

const BLOCK_FENCE = '$$';

function isOnBlockFenceLine(editor: Editor): boolean {
  const { empty, $from } = editor.state.selection;
  if (!empty || $from.parent.type.name !== 'paragraph') return false;
  return $from.parent.textContent === BLOCK_FENCE && $from.parentOffset === $from.parent.content.size;
}

function handleEnter(editor: Editor): boolean {
  const { selection } = editor.state;
  if (selection instanceof NodeSelection && isMathNodeName(selection.node.type.name)) return editMathAt(editor, selection.from);
  if (!isOnBlockFenceLine(editor)) return false;
  const { $from } = selection;
  editor.commands.deleteRange({ from: $from.start(), to: $from.pos });
  startMathInsertion(editor, true);
  return true;
}

export const MathEditing = Extension.create({
  name: 'mathEditing',
  // Ahead of list items and code blocks, whose Enter would otherwise split the line first.
  priority: 120,

  addInputRules() {
    const inlineMathType = this.editor.schema.nodes[INLINE_MATH_NODE];
    const blockMathType = this.editor.schema.nodes[BLOCK_MATH_NODE];
    if (!inlineMathType || !blockMathType) return [];
    return [doubleDollarMathInputRule(inlineMathType, blockMathType), inlineMathInputRule(inlineMathType)];
  },

  addKeyboardShortcuts() {
    return { Enter: ({ editor }) => handleEnter(editor) };
  },

  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin({
        key: new PluginKey('mathClickToEdit'),
        props: {
          handleClickOn: (_view, _position, node, nodePosition, _event, isDirectClick) => {
            if (!isDirectClick || !editor.isEditable || !isMathNodeName(node.type.name)) return false;
            return editMathAt(editor, nodePosition);
          },
        },
      }),
    ];
  },
});

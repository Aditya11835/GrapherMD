// Opening the math editor for a new formula at the caret or for an existing one, and writing the
// result back: saving empty TeX removes the formula, and the caret ends up just after it.

import type { Editor } from '@tiptap/core';
import { Selection } from '@tiptap/pm/state';
import { openMathEditor } from './mathEditorStore';
import { BLOCK_MATH_NODE, INLINE_MATH_NODE } from './mathNodes';

const MATH_NODE_NAMES = new Set([INLINE_MATH_NODE, BLOCK_MATH_NODE]);

export function isMathNodeName(nodeName: string): boolean {
  return MATH_NODE_NAMES.has(nodeName);
}

function caretAnchor(editor: Editor) {
  const caretCoords = editor.view.coordsAtPos(editor.state.selection.from);
  return { top: caretCoords.top, bottom: caretCoords.bottom, left: caretCoords.left };
}

function insertMath(editor: Editor, position: number, latex: string, isDisplayMode: boolean): void {
  if (!isDisplayMode) {
    editor.chain().focus().insertContentAt(position, { type: INLINE_MATH_NODE, attrs: { latex } }).run();
    return;
  }
  const $position = editor.state.doc.resolve(position);
  const isInEmptyParagraph = $position.parent.type.name === 'paragraph' && $position.parent.content.size === 0;
  const range = isInEmptyParagraph ? { from: $position.before(), to: $position.after() } : position;
  editor.chain().focus().insertContentAt(range, { type: BLOCK_MATH_NODE, attrs: { latex } }).run();
}

export function startMathInsertion(editor: Editor, isDisplayMode: boolean): void {
  const position = editor.state.selection.from;
  openMathEditor({
    anchorRect: caretAnchor(editor),
    initialLatex: '',
    isDisplayMode,
    save: (latex) => (latex ? insertMath(editor, position, latex, isDisplayMode) : editor.commands.focus()),
    cancel: () => editor.commands.focus(),
  });
}

function replaceMathAt(editor: Editor, position: number, nodeName: string, latex: string): void {
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const node = tr.doc.nodeAt(position);
      if (node?.type.name !== nodeName) return false;
      if (latex) tr.setNodeMarkup(position, undefined, { ...node.attrs, latex });
      else tr.delete(position, position + node.nodeSize);
      const caretPosition = latex ? position + node.nodeSize : position;
      tr.setSelection(Selection.near(tr.doc.resolve(caretPosition)));
      return true;
    })
    .run();
}

export function editMathAt(editor: Editor, position: number): boolean {
  const node = editor.state.doc.nodeAt(position);
  const nodeElement = editor.view.nodeDOM(position);
  if (!node || !isMathNodeName(node.type.name) || !(nodeElement instanceof HTMLElement)) return false;
  const nodeRect = nodeElement.getBoundingClientRect();
  const nodeName = node.type.name;
  openMathEditor({
    anchorRect: { top: nodeRect.top, bottom: nodeRect.bottom, left: nodeRect.left },
    initialLatex: typeof node.attrs.latex === 'string' ? node.attrs.latex : '',
    isDisplayMode: nodeName === BLOCK_MATH_NODE,
    save: (latex) => replaceMathAt(editor, position, nodeName, latex),
    cancel: () => editor.commands.focus(),
  });
  return true;
}

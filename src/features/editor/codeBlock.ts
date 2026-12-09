// Code block node with one behavior for every way of starting it: "```" (or "~~~") then Space or
// Enter runs the same command as the slash menu's Code block, also on a list line. Enter inside a
// block always adds a line; three Enters at the end still leave the block.

import type { Editor, KeyboardShortcutCommand } from '@tiptap/core';
import { InputRule } from '@tiptap/core';
import CodeBlock from '@tiptap/extension-code-block';

const FENCE_WITH_SPACE = /^(?:```|~~~)([\w+#-]*)\s$/;
const FENCE_LINE = /^(?:```|~~~)([\w+#-]*)$/;

function languageAttributes(language: string | undefined): { language: string } | undefined {
  return language ? { language } : undefined;
}

// The fence's language when the caret ends a paragraph that holds only a fence, otherwise null.
function typedFenceLanguage(editor: Editor): string | null {
  const { empty, $from } = editor.state.selection;
  const isAtParagraphEnd = $from.parent.type.name === 'paragraph' && $from.parentOffset === $from.parent.content.size;
  if (!empty || !isAtParagraphEnd) return null;
  return FENCE_LINE.exec($from.parent.textContent)?.[1] ?? null;
}

function startCodeBlockFromFence(editor: Editor, language: string): boolean {
  const { $from } = editor.state.selection;
  return editor.chain().deleteRange({ from: $from.start(), to: $from.pos }).setCodeBlock(languageAttributes(language)).run();
}

export const FencedCodeBlock = CodeBlock.extend({
  // Ahead of list items, whose Enter would otherwise split the item instead of starting or extending code.
  priority: 110,

  addInputRules() {
    return [
      new InputRule({
        find: FENCE_WITH_SPACE,
        handler: ({ range, match, chain }) => {
          chain().deleteRange(range).setCodeBlock(languageAttributes(match[1])).run();
        },
      }),
    ];
  },

  addKeyboardShortcuts() {
    const inheritedShortcuts: Record<string, KeyboardShortcutCommand> = this.parent?.() ?? {};
    const enter: KeyboardShortcutCommand = (props) => {
      const fenceLanguage = typedFenceLanguage(props.editor);
      if (fenceLanguage !== null) return startCodeBlockFromFence(props.editor, fenceLanguage);
      if (inheritedShortcuts.Enter?.(props)) return true;
      if (!props.editor.isActive(this.name)) return false;
      return props.editor.commands.command(({ tr }) => {
        tr.insertText('\n').scrollIntoView();
        return true;
      });
    };
    return { ...inheritedShortcuts, Enter: enter };
  },
});

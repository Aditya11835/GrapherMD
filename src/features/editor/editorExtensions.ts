// Builds the TipTap extension list for one editor: StarterKit with heading levels and link options,
// undo history with both Redo keys, code blocks started the same way from fences or the slash menu,
// no spellcheck inside code, task lists, inline and block math, text and background colors, find
// highlights, placeholder, Markdown support, link behavior, the slash menu, and the right-click menu.

import type { AnyExtension } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { ContextMenuTrigger } from '../context-menu';
import { FindInPage } from '../find-replace';
import { MATH_EXTENSIONS } from '../math';
import { SlashCommand } from '../slash-menu';
import { BackgroundColor, ColorMenuShortcut, TextColor } from '../text-color';
import { FencedCodeBlock } from './codeBlock';
import { LinkBehavior } from './linkBehavior';
import { insertSubPage, pickAndApplyLink } from './linkInsertion';
import { Strikethrough } from './strikethrough';
import { PlatformUndoRedo } from './undoRedo';
import type { EditorHost } from './types';

// Deep enough for a long writing session, bounded so history never grows without limit.
const UNDO_DEPTH = 500;
const UNDO_GROUP_DELAY_MS = 600;
// Identifiers and commands in code are rarely dictionary words, so they are not spellchecked.
const NO_SPELLCHECK = { spellcheck: 'false' };

interface ExtensionContext {
  host: EditorHost;
  getSourceFilePath: () => string;
  isVaultPage: boolean;
}

// Built once per editor session.
export function createEditorExtensions({ host, getSourceFilePath, isVaultPage }: ExtensionContext): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      // Replaced below: code blocks get one start behavior for fences and the slash menu,
      // strikethrough a key that is not Save As, and undo history both Redo keys.
      codeBlock: false,
      code: { HTMLAttributes: NO_SPELLCHECK },
      strike: false,
      undoRedo: false,
      // No automatic empty paragraph after the last block; clicking below the content adds one instead.
      trailingNode: false,
      link: { openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { target: null, rel: null } },
    }),
    FencedCodeBlock.configure({ HTMLAttributes: NO_SPELLCHECK }),
    Strikethrough,
    PlatformUndoRedo.configure({ depth: UNDO_DEPTH, newGroupDelay: UNDO_GROUP_DELAY_MS }),
    TaskList,
    TaskItem.configure({ nested: true }),
    ...MATH_EXTENSIONS,
    TextColor,
    BackgroundColor.configure({ multicolor: true }),
    ColorMenuShortcut,
    FindInPage,
    Placeholder.configure({ placeholder: 'Write, or type / for blocks' }),
    Markdown.configure({ indentation: { style: 'space', size: 2 } }),
    LinkBehavior.configure({ host, getSourceFilePath }),
    SlashCommand.configure({
      context: {
        canCreateSubPage: () => isVaultPage,
        insertSubPage: (editor) => void insertSubPage(editor, host, getSourceFilePath()),
        openLinkPicker: (editor) => void pickAndApplyLink(editor, host, getSourceFilePath()),
      },
    }),
    ContextMenuTrigger,
  ];
}

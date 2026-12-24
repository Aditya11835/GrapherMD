// Builds the TipTap extension list for one editor: StarterKit with heading levels and link options,
// undo history with both Redo keys, code blocks started the same way from fences or the slash menu,
// no spellcheck inside code, task lists, inline and block math, Markdown tables, images and attached
// files, text and background colors, find highlights, placeholder, Markdown support, link behavior,
// the slash menu, and the right-click menu.

import type { AnyExtension } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { createAttachmentExtensions, pickAndInsertAttachments, type AttachmentEnvironment } from '../attachments';
import { ContextMenuTrigger } from '../context-menu';
import { FindInPage } from '../find-replace';
import { MATH_EXTENSIONS } from '../math';
import { SlashCommand, type SlashCommandContext } from '../slash-menu';
import { TABLE_EXTENSIONS } from '../tables';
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
function slashCommandContext({ host, getSourceFilePath, isVaultPage }: ExtensionContext, attachmentEnvironment: AttachmentEnvironment): SlashCommandContext {
  return {
    canCreateSubPage: () => isVaultPage,
    insertSubPage: (editor) => void insertSubPage(editor, host, getSourceFilePath()),
    openLinkPicker: (editor) => void pickAndApplyLink(editor, host, getSourceFilePath()),
    canAttachFiles: () => isVaultPage,
    attachFiles: (editor, kind) => void pickAndInsertAttachments(editor, kind, attachmentEnvironment),
  };
}

export function createEditorExtensions({ host, getSourceFilePath, isVaultPage }: ExtensionContext): AnyExtension[] {
  const attachmentEnvironment: AttachmentEnvironment = {
    getSourceFilePath,
    getAttachmentLocation: () => host.attachmentLocationFor(getSourceFilePath()),
  };
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      // Replaced below: code blocks get one start behavior for fences and the slash menu,
      // strikethrough a key that is not Save As, undo history both Redo keys, and paragraphs read
      // image and file lines as attachment blocks.
      codeBlock: false,
      paragraph: false,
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
    ...TABLE_EXTENSIONS,
    ...createAttachmentExtensions(attachmentEnvironment),
    TextColor,
    BackgroundColor.configure({ multicolor: true }),
    ColorMenuShortcut,
    FindInPage,
    Placeholder.configure({ placeholder: 'Write, or type / for blocks' }),
    Markdown.configure({ indentation: { style: 'space', size: 2 } }),
    LinkBehavior.configure({ host, getSourceFilePath }),
    SlashCommand.configure({ context: slashCommandContext({ host, getSourceFilePath, isVaultPage }, attachmentEnvironment) }),
    ContextMenuTrigger,
  ];
}

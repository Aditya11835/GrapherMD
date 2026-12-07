// Builds the TipTap extension list for one editor: StarterKit with heading levels, undo depth, and
// link options, task lists, placeholder, Markdown support, link behavior, and the slash menu.

import type { AnyExtension } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { SlashCommand } from '../slash-menu';
import { LinkBehavior } from './linkBehavior';
import { insertSubPage, pickAndApplyLink } from './linkInsertion';
import type { EditorHost } from './types';

// Deep enough for a long writing session, bounded so history never grows without limit.
const UNDO_DEPTH = 500;
const UNDO_GROUP_DELAY_MS = 600;

interface ExtensionContext {
  host: EditorHost;
  getSourceFilePath: () => string;
  isVaultPage: boolean;
}

// Built once per editor session.
export function createEditorExtensions({ host, getSourceFilePath, isVaultPage }: ExtensionContext): AnyExtension[] {
  return [
    StarterKit.configure({
      // The page title is the file's "#" line, so editor headings 1 to 5 are "##" to "######".
      heading: { levels: [1, 2, 3, 4, 5] },
      // Underline has no plain Markdown form, so it would not survive a save.
      underline: false,
      // No automatic empty paragraph after the last block; clicking below the content adds one instead.
      trailingNode: false,
      undoRedo: { depth: UNDO_DEPTH, newGroupDelay: UNDO_GROUP_DELAY_MS },
      link: { openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { target: null, rel: null } },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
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
  ];
}

import type { AnyExtension } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { SlashCommand } from '../slash-menu';
import { PageLink } from './pageLinkNode';
import type { EditorHost } from './types';

// Built once per editor session.
export function createEditorExtensions(host: EditorHost): AnyExtension[] {
  return [
    StarterKit.configure({
      // Underline has no plain Markdown form, so it would not survive a save.
      underline: false,
      link: { openOnClick: true, autolink: true, defaultProtocol: 'https' },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Placeholder.configure({ placeholder: 'Write, or type / for blocks' }),
    Markdown.configure({ indentation: { style: 'space', size: 2 } }),
    PageLink.configure({ onOpenPageLink: host.openPageLink }),
    SlashCommand.configure({
      context: {
        canCreateSubPage: host.canCreateSubPage,
        createSubPage: host.createSubPage,
      },
    }),
  ];
}

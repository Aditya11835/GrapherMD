// TipTap extension that opens the slash menu when "/" is typed and runs the chosen command.
// Bridges TipTap's suggestion plugin to the menu store and its keyboard handling.

import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from '@tiptap/suggestion';
import { filterSlashCommands } from './slashCommands';
import { chooseSelectedSlashItem, hideSlashMenu, moveSlashSelection, showSlashMenu } from './slashMenuStore';
import type { SlashCommandContext, SlashCommandItem } from './types';

const slashPluginKey = new PluginKey('slashCommand');

type SlashSuggestionProps = SuggestionProps<SlashCommandItem, SlashCommandItem>;

function syncMenu(props: SlashSuggestionProps): void {
  const caretRect = props.clientRect?.() ?? null;
  showSlashMenu({
    items: props.items,
    caretRect: caretRect ? { top: caretRect.top, bottom: caretRect.bottom, left: caretRect.left } : null,
    selectItem: (commandItem) => props.command(commandItem),
  });
}

function handleMenuKey({ event }: SuggestionKeyDownProps): boolean {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    moveSlashSelection(event.key === 'ArrowDown' ? 1 : -1);
    return true;
  }
  if (event.key === 'Enter' || event.key === 'Tab') return chooseSelectedSlashItem();
  return false;
}

export const SlashCommand = Extension.create<{ context: SlashCommandContext }>({
  name: 'slashCommand',

  addOptions() {
    return {
      context: {
        canCreateSubPage: () => false,
        insertSubPage: () => undefined,
        openLinkPicker: () => undefined,
        canAttachFiles: () => false,
        attachFiles: () => undefined,
      },
    };
  },

  addProseMirrorPlugins() {
    const { context } = this.options;
    return [
      Suggestion<SlashCommandItem, SlashCommandItem>({
        editor: this.editor,
        pluginKey: slashPluginKey,
        char: '/',
        // Code is literal text; a "/" there is a path or a comment, not a command.
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query, editor }) => filterSlashCommands(query, context, editor),
        command: ({ editor, range, props: item }) => item.run(editor, range, context),
        render: () => ({
          onStart: syncMenu,
          onUpdate: syncMenu,
          onKeyDown: handleMenuKey,
          onExit: hideSlashMenu,
        }),
      }),
    ];
  },
});

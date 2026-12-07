// Types for slash commands and the context the editor provides to them.

import type { Editor, Range } from '@tiptap/core';
export interface SlashCommandContext {
  canCreateSubPage: () => boolean;
  insertSubPage: (editor: Editor) => void;
  openLinkPicker: (editor: Editor) => void;
}

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  glyph: string;
  keywords: string[];
  isAvailable?: (context: SlashCommandContext) => boolean;
  run: (editor: Editor, range: Range, context: SlashCommandContext) => void;
}

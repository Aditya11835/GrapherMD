import type { Editor, Range } from '@tiptap/core';
import type { WikiLink } from '../../core/wikiLinks';

export interface SlashCommandContext {
  canCreateSubPage: () => boolean;
  createSubPage: () => Promise<WikiLink | null>;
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

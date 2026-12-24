// Types for slash commands and the context the editor provides to them.

import type { Editor, Range } from '@tiptap/core';
import type { AttachmentPickerKind } from '../../adapters';

export interface SlashCommandContext {
  canCreateSubPage: () => boolean;
  insertSubPage: (editor: Editor) => void;
  openLinkPicker: (editor: Editor) => void;
  // Images and files are stored in the vault, so pages outside one cannot take them.
  canAttachFiles: () => boolean;
  attachFiles: (editor: Editor, kind: AttachmentPickerKind) => void;
}

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  glyph: string;
  keywords: string[];
  isAvailable?: (context: SlashCommandContext, editor: Editor) => boolean;
  run: (editor: Editor, range: Range, context: SlashCommandContext) => void;
}

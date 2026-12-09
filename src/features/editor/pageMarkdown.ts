// Converts between file text and editor Markdown. For vault pages the "# Title" line is lifted out
// into the title field on load and written back in front of the body on save.

import { joinMarkdownFile, splitFrontMatter, splitTitleLine, withTitleLine } from '../../core/markdownFile';
import type { EditorFileInfo } from './types';

export interface EditorContentSource {
  frontMatter: string;
  markdown: string;
}

// Vault pages: the "# Title" line is shown as the page title; every other heading keeps its level.
export function contentForEditor(fileText: string, fileInfo: EditorFileInfo): EditorContentSource {
  const { frontMatter, body } = splitFrontMatter(fileText);
  if (!fileInfo.isVaultPage) return { frontMatter, markdown: body };
  return { frontMatter, markdown: splitTitleLine(body, fileInfo.title).content };
}

export function fileTextFromEditor(editorMarkdown: string, frontMatter: string, fileInfo: EditorFileInfo): string {
  const body = fileInfo.isVaultPage ? withTitleLine(fileInfo.title, editorMarkdown) : editorMarkdown;
  return joinMarkdownFile({ frontMatter, body });
}

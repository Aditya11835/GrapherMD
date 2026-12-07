// Converts between file text and editor Markdown. For vault pages the "# Title" line is lifted out
// and headings move up one level; saving reverses both.

import { joinMarkdownFile, splitFrontMatter, splitTitleLine, withTitleLine } from '../../core/markdownFile';
import { shiftAtxHeadings } from '../../core/markdownText';
import type { EditorFileInfo } from './types';

export interface EditorContentSource {
  frontMatter: string;
  markdown: string;
}

// Vault pages: the "# Title" line is shown as the page title, and "## X" is the editor's Heading 1.
export function contentForEditor(fileText: string, fileInfo: EditorFileInfo): EditorContentSource {
  const { frontMatter, body } = splitFrontMatter(fileText);
  if (!fileInfo.isVaultPage) return { frontMatter, markdown: body };
  return { frontMatter, markdown: shiftAtxHeadings(splitTitleLine(body, fileInfo.title).content, -1) };
}

export function fileTextFromEditor(editorMarkdown: string, frontMatter: string, fileInfo: EditorFileInfo): string {
  const body = fileInfo.isVaultPage ? withTitleLine(fileInfo.title, shiftAtxHeadings(editorMarkdown, 1)) : editorMarkdown;
  return joinMarkdownFile({ frontMatter, body });
}

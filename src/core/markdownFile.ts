// Splits and joins the parts of a Markdown file: YAML front matter, the "# Title" line that vault
// pages start with, and the body. Guarantees files end with exactly one newline.

const FRONT_MATTER_PATTERN = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

export interface MarkdownFileParts {
  frontMatter: string;
  body: string;
}

// YAML front matter is not editable in the WYSIWYG view, so it is set aside on load and written back
// unchanged on save instead of being turned into a horizontal rule and a paragraph.
export function splitFrontMatter(fileText: string): MarkdownFileParts {
  const match = FRONT_MATTER_PATTERN.exec(fileText);
  if (!match) return { frontMatter: '', body: fileText };
  return { frontMatter: match[0], body: fileText.slice(match[0].length) };
}

export function joinMarkdownFile({ frontMatter, body }: MarkdownFileParts): string {
  const trimmedBody = body.replace(/\s+$/, '');
  const bodyWithNewline = trimmedBody ? `${trimmedBody}\n` : '';
  const separator = frontMatter && !frontMatter.endsWith('\n') ? '\n' : '';
  return `${frontMatter}${separator}${bodyWithNewline}`;
}

export function titleLine(title: string): string {
  return `# ${title}`;
}

// A vault page starts with "# <its title>". That line belongs to the page title, not the body;
// any other first heading is ordinary content and stays in the body.
export function splitTitleLine(body: string, title: string): { hasTitleLine: boolean; content: string } {
  const lines = body.split('\n');
  const firstTextIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstTextIndex < 0 || lines[firstTextIndex]?.trim() !== titleLine(title)) return { hasTitleLine: false, content: body };
  return { hasTitleLine: true, content: lines.slice(firstTextIndex + 1).join('\n').replace(/^\s*\n/, '') };
}

export function withTitleLine(title: string, content: string): string {
  const trimmedContent = content.replace(/^\s+/, '');
  return trimmedContent ? `${titleLine(title)}\n\n${trimmedContent}` : `${titleLine(title)}\n`;
}

// After a rename the title line on disk follows the new title; files without one are left alone.
export function replaceTitleLine(fileText: string, previousTitle: string, nextTitle: string): string | null {
  const { frontMatter, body } = splitFrontMatter(fileText);
  const { hasTitleLine, content } = splitTitleLine(body, previousTitle);
  if (!hasTitleLine) return null;
  return joinMarkdownFile({ frontMatter, body: withTitleLine(nextTitle, content) });
}

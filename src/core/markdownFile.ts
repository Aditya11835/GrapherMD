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

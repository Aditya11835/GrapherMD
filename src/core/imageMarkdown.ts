// Reads and writes Markdown image and link syntax for attachments. An image's display width is kept
// the way Obsidian keeps it, after a "|" in the alt text: ![photo|320](attachments/photo.png).

const ALT_WIDTH_PATTERN = /^(.*?)\|(\d{1,5})(?:x\d{1,5})?$/s;

export interface ImageAltParts {
  alt: string;
  width: number | null;
}

export function parseImageAlt(rawAlt: string): ImageAltParts {
  const widthMatch = ALT_WIDTH_PATTERN.exec(rawAlt);
  if (!widthMatch) return { alt: rawAlt, width: null };
  const width = Number(widthMatch[2]);
  return { alt: (widthMatch[1] ?? '').trimEnd(), width: width > 0 ? width : null };
}

function escapeLinkText(text: string): string {
  return text.replace(/[[\]\\]/g, (character) => `\\${character}`);
}

// Hrefs with spaces (from pasted HTML) are wrapped in <> so they stay one Markdown token.
function formatHref(href: string): string {
  return /[\s()]/.test(href) ? `<${href}>` : href;
}

export interface ImageMarkdownParts {
  src: string;
  alt: string;
  title: string;
  width: number | null;
}

export function imageMarkdown({ src, alt, title, width }: ImageMarkdownParts): string {
  const altWithWidth = width ? `${alt}|${Math.round(width)}` : alt;
  const titlePart = title ? ` "${title.replace(/"/g, '\\"')}"` : '';
  return `![${escapeLinkText(altWithWidth)}](${formatHref(src)}${titlePart})`;
}

export function linkMarkdown(label: string, href: string): string {
  return `[${escapeLinkText(label)}](${formatHref(href)})`;
}

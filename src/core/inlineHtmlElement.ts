// Finds an inline HTML element such as <span style="color: #e03e3e">text</span> at the start of
// Markdown source, matching nested elements of the same name and skipping code spans, and reads a
// property from its style attribute.

export interface InlineHtmlElement {
  // The whole element, opening and closing tags included.
  raw: string;
  // The Markdown between the tags.
  innerMarkdown: string;
  style: string;
}

const STYLE_ATTRIBUTE = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const CODE_SPAN = /^(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)/;

function escapeForRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function styleOf(attributes: string): string {
  const styleMatch = STYLE_ATTRIBUTE.exec(attributes);
  return styleMatch?.[1] ?? styleMatch?.[2] ?? '';
}

export function matchInlineHtmlElement(markdown: string, tagName: string): InlineHtmlElement | null {
  const escapedTagName = escapeForRegex(tagName);
  const openingTag = new RegExp(`^<${escapedTagName}(\\s[^>]*)?>`, 'i').exec(markdown);
  if (!openingTag) return null;
  const tagOrCodeSpan = new RegExp(`<(/?)${escapedTagName}(?:\\s[^>]*)?>|\`+`, 'gi');
  tagOrCodeSpan.lastIndex = openingTag[0].length;
  let depth = 1;
  for (let match = tagOrCodeSpan.exec(markdown); match; match = tagOrCodeSpan.exec(markdown)) {
    if (match[0].startsWith('`')) {
      const codeSpan = CODE_SPAN.exec(markdown.slice(match.index));
      if (codeSpan) tagOrCodeSpan.lastIndex = match.index + codeSpan[0].length;
      continue;
    }
    depth += match[1] ? -1 : 1;
    if (depth > 0) continue;
    return {
      raw: markdown.slice(0, tagOrCodeSpan.lastIndex),
      innerMarkdown: markdown.slice(openingTag[0].length, match.index),
      style: styleOf(openingTag[1] ?? ''),
    };
  }
  return null;
}

// readStyleProperty("color: red; background-color: blue", "color") is "red", not "blue".
export function readStyleProperty(style: string, propertyName: string): string | null {
  for (const declaration of style.split(';')) {
    const separatorIndex = declaration.indexOf(':');
    if (separatorIndex < 0) continue;
    if (declaration.slice(0, separatorIndex).trim().toLowerCase() !== propertyName) continue;
    return declaration.slice(separatorIndex + 1).trim();
  }
  return null;
}

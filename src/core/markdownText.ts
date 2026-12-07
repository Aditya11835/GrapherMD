// Text-level Markdown helpers that work line by line and skip fenced and inline code, where "#"
// and "[..](..)" are literal: finding and rewriting links, and shifting heading levels.

const FENCE_PATTERN = /^ {0,3}(`{3,}|~{3,})/;
const INLINE_CODE_PATTERN = /(`+)[^`]*?\1/g;
const MARKDOWN_LINK_PATTERN = /(!?)\[([^\]\n]*)\]\((<[^>\n]+>|[^)\s]+)((?:\s+"[^"\n]*")?)\)/g;
const ATX_HEADING_PATTERN = /^( {0,3})(#{1,6})(?=\s|$)/;

function mapProseLines(text: string, mapLine: (line: string) => string): string {
  let openFence: string | null = null;
  return text
    .split('\n')
    .map((line) => {
      const fenceMatch = FENCE_PATTERN.exec(line);
      if (fenceMatch?.[1]) {
        const fenceMarker = fenceMatch[1];
        if (openFence === null) openFence = fenceMarker[0] ?? null;
        else if (fenceMarker[0] === openFence) openFence = null;
        return line;
      }
      return openFence === null ? mapLine(line) : line;
    })
    .join('\n');
}

function mapOutsideInlineCode(line: string, mapText: (text: string) => string): string {
  let result = '';
  let lastIndex = 0;
  for (const match of line.matchAll(INLINE_CODE_PATTERN)) {
    result += mapText(line.slice(lastIndex, match.index)) + match[0];
    lastIndex = match.index + match[0].length;
  }
  return result + mapText(line.slice(lastIndex));
}

export interface MarkdownLink {
  label: string;
  href: string;
}

// Rewrites [label](href) links; return null from rewriteLink to keep a link unchanged. Images are skipped.
export function rewriteMarkdownLinks(text: string, rewriteLink: (link: MarkdownLink) => MarkdownLink | null): string {
  return mapProseLines(text, (line) =>
    mapOutsideInlineCode(line, (segment) =>
      segment.replace(MARKDOWN_LINK_PATTERN, (whole, imageMarker: string, label: string, rawHref: string, linkTitle: string) => {
        if (imageMarker) return whole;
        const href = rawHref.startsWith('<') ? rawHref.slice(1, -1) : rawHref;
        const rewritten = rewriteLink({ label, href });
        return rewritten ? `[${rewritten.label}](${rewritten.href}${linkTitle})` : whole;
      }),
    ),
  );
}

export function findMarkdownLinks(text: string): MarkdownLink[] {
  const links: MarkdownLink[] = [];
  rewriteMarkdownLinks(text, (link) => {
    links.push(link);
    return null;
  });
  return links;
}

// Page titles occupy "#", so in the file every heading sits one level below what the editor shows.
export function shiftAtxHeadings(text: string, levelChange: 1 | -1): string {
  return mapProseLines(text, (line) =>
    line.replace(ATX_HEADING_PATTERN, (_whole, indent: string, hashes: string) => {
      const nextLevel = Math.min(6, Math.max(1, hashes.length + levelChange));
      return `${indent}${'#'.repeat(nextLevel)}`;
    }),
  );
}

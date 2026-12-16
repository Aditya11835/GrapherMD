// Recognizes TeX math in Markdown source: inline $...$ following Pandoc's rules (so prices such as
// "$5 and $10" stay text), $$...$$ inside a paragraph, and display $$...$$ blocks that start a line.

export interface MathMatch {
  raw: string;
  latex: string;
}

// The opening $ is followed by a non-space, the closing $ follows a non-space and is not followed
// by a digit or another $. A backslash escapes the character after it, so \$ never closes.
const INLINE_MATH = /^\$(?![\s$])((?:\\[\s\S]|[^\\$])+?)(?<!\s)\$(?![\d$])/;
const DOUBLE_DOLLAR_INLINE_MATH = /^\$\$(?!\$)((?:\\[\s\S]|[^\\$])+?)\$\$/;
const BLOCK_MATH = /^ {0,3}\$\$([\s\S]*?)\$\$[ \t]*(?:\n|$)/;
const BLOCK_MATH_LINE_START = /(?:^|\n) {0,3}\$\$/;
const BLANK_LINE = /\n[ \t]*\n/;

function isEscapedAt(source: string, index: number): boolean {
  let backslashCount = 0;
  for (let position = index - 1; position >= 0 && source[position] === '\\'; position -= 1) backslashCount += 1;
  return backslashCount % 2 === 1;
}

export function findInlineMathStart(source: string): number {
  for (let index = source.indexOf('$'); index !== -1; index = source.indexOf('$', index + 1)) {
    if (!isEscapedAt(source, index)) return index;
  }
  return -1;
}

export function matchInlineMath(source: string): MathMatch | null {
  const match = DOUBLE_DOLLAR_INLINE_MATH.exec(source) ?? INLINE_MATH.exec(source);
  if (!match?.[1]) return null;
  const latex = match[1].trim();
  return latex ? { raw: match[0], latex } : null;
}

export function findBlockMathStart(source: string): number {
  const match = BLOCK_MATH_LINE_START.exec(source);
  if (!match) return -1;
  return match[0].startsWith('\n') ? match.index + 1 : match.index;
}

// A block may span lines but not a blank line, so a stray "$$" cannot swallow later paragraphs.
export function matchBlockMath(source: string): MathMatch | null {
  const match = BLOCK_MATH.exec(source);
  if (!match?.[1] || BLANK_LINE.test(match[1])) return null;
  const latex = match[1].trim();
  return latex ? { raw: match[0], latex } : null;
}

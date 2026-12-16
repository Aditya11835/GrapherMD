// Text matching for find and replace: builds a pattern from a query and its options (match case,
// whole word, regular expression), finds the matches in a string, and expands "$1"-style
// replacements for regular expression matches.

export interface TextSearchOptions {
  isCaseSensitive: boolean;
  isWholeWord: boolean;
  isRegex: boolean;
}

export type SearchPattern = { kind: 'empty' } | { kind: 'invalid'; message: string } | { kind: 'valid'; pattern: RegExp };

export interface TextMatch {
  start: number;
  end: number;
  // Capture groups of a regular expression match, for "$1" and "$<name>" in the replacement.
  groups: readonly (string | undefined)[];
  namedGroups: Readonly<Record<string, string | undefined>>;
}

const REGEX_SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/g;
// Letters and digits of every script count as word characters, not just ASCII.
const WORD_START = '(?<![\\p{L}\\p{N}_])';
const WORD_END = '(?![\\p{L}\\p{N}_])';

export function escapeRegExp(text: string): string {
  return text.replace(REGEX_SPECIAL_CHARACTERS, '\\$&');
}

export function buildSearchPattern(query: string, options: TextSearchOptions): SearchPattern {
  if (query === '') return { kind: 'empty' };
  const source = options.isRegex ? query : escapeRegExp(query);
  const wrappedSource = options.isWholeWord ? `${WORD_START}(?:${source})${WORD_END}` : source;
  const flags = options.isCaseSensitive ? 'gu' : 'giu';
  try {
    return { kind: 'valid', pattern: new RegExp(wrappedSource, flags) };
  } catch (error) {
    return { kind: 'invalid', message: error instanceof Error ? error.message : 'Invalid regular expression.' };
  }
}

// Empty matches (from patterns such as "a*") are skipped: there is nothing to highlight or replace.
export function findTextMatches(text: string, pattern: RegExp, limit: number): TextMatch[] {
  const matches: TextMatch[] = [];
  for (const match of text.matchAll(pattern)) {
    if (matches.length >= limit) break;
    if (match[0] === '') continue;
    matches.push({ start: match.index, end: match.index + match[0].length, groups: [...match], namedGroups: { ...match.groups } });
  }
  return matches;
}

const REPLACEMENT_TOKEN = /\$(\$|&|<([^>]*)>|\d{1,2})/g;

// Follows String.prototype.replace: "$$" is a dollar sign, "$&" the whole match, "$1" a group,
// "$<name>" a named group. A token naming a group that does not exist is kept as written.
export function expandReplacement(replacement: string, match: TextMatch): string {
  return replacement.replace(REPLACEMENT_TOKEN, (token: string, body: string, groupName: string | undefined) => {
    if (body === '$') return '$';
    if (body === '&') return match.groups[0] ?? '';
    if (groupName !== undefined) return groupName in match.namedGroups ? (match.namedGroups[groupName] ?? '') : token;
    const groupIndex = Number(body);
    if (groupIndex > 0 && groupIndex < match.groups.length) return match.groups[groupIndex] ?? '';
    return token;
  });
}

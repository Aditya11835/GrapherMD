// Pure helpers for link targets: tell web links from page links, turn typed text into a web address,
// resolve a relative Markdown href to an absolute path, and build the relative href between two files.

import { getDirName, toPosixPath } from './paths';

const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const BARE_DOMAIN_PATTERN = /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/:?#].*)?$/i;

// Web and mail links; everything else is a path to a page relative to the linking file.
export function isExternalHref(href: string): boolean {
  return SCHEME_PATTERN.test(href) || href.startsWith('//');
}

// "example.com/docs" becomes "https://example.com/docs"; returns null when the text is not a web address.
export function toWebHref(text: string): string | null {
  const trimmedText = text.trim();
  if (/^(?:https?|mailto):/i.test(trimmedText)) return trimmedText;
  return BARE_DOMAIN_PATTERN.test(trimmedText) && !/\s/.test(trimmedText) ? `https://${trimmedText}` : null;
}

function normalizeSegments(posixPath: string): string {
  const resolvedSegments: string[] = [];
  for (const segment of posixPath.split('/')) {
    if (segment === '.') continue;
    if (segment === '..' && resolvedSegments.length > 1) resolvedSegments.pop();
    else if (segment !== '..') resolvedSegments.push(segment);
  }
  return resolvedSegments.join('/');
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

// Turns a relative href written in sourceFilePath into an absolute path, or null for web links.
export function resolveLinkTarget(sourceFilePath: string, href: string): string | null {
  const pathPart = href.split(/[?#]/)[0] ?? '';
  if (!pathPart || isExternalHref(href) || pathPart.startsWith('/')) return null;
  const decodedPath = pathPart.split('/').map(decodeSegment).join('/');
  return normalizeSegments(`${getDirName(toPosixPath(sourceFilePath))}/${decodedPath}`);
}

// Spaces and parentheses are encoded so the link stays one Markdown token in every viewer.
function encodeSegment(segment: string): string {
  return encodeURIComponent(segment).replace(/[()]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}

// The relative href from sourceFilePath to targetFilePath, or null when they are on different drives.
export function linkHrefBetween(sourceFilePath: string, targetFilePath: string): string | null {
  const sourceSegments = getDirName(toPosixPath(sourceFilePath)).split('/');
  const targetSegments = toPosixPath(targetFilePath).split('/');
  if (sourceSegments[0]?.toLowerCase() !== targetSegments[0]?.toLowerCase()) return null;

  let sharedCount = 0;
  while (sharedCount < sourceSegments.length && sourceSegments[sharedCount] === targetSegments[sharedCount]) sharedCount += 1;
  const upSegments = sourceSegments.slice(sharedCount).map(() => '..');
  const downSegments = targetSegments.slice(sharedCount).map(encodeSegment);
  return [...upSegments, ...downSegments].join('/');
}

// Rewrites links after pages move or are renamed, in files on disk and in open tabs, so every
// link keeps pointing at the same page. Link text equal to the old title takes the new title.

import { fileSystem } from '../../adapters';
import { isExternalHref, linkHrefBetween, resolveLinkTarget } from '../../core/linkPaths';
import { rewriteMarkdownLinks, type MarkdownLink } from '../../core/markdownText';
import { isPathInside, isSamePath, toPosixPath } from '../../core/paths';
import { findTabByPath } from '../document';
import { rewriteTabLinks } from '../editor';
import { notifyError } from '../notifications';
import type { PathMove, PathsMovedEvent } from '../vault';
import { reindexFile } from './linkIndexer';
import { currentLinkIndex, type IndexedPage } from './linkIndexStore';

export function movedPathOf(moves: PathMove[], filePath: string): string {
  const posixPath = toPosixPath(filePath);
  for (const { fromPath, toPath } of moves) {
    if (isSamePath(fromPath, posixPath)) return toPosixPath(toPath);
    if (isPathInside(fromPath, posixPath)) return `${toPosixPath(toPath)}${posixPath.slice(toPosixPath(fromPath).length)}`;
  }
  return posixPath;
}

function hrefSuffix(href: string): string {
  return /[?#].*$/.exec(href)?.[0] ?? '';
}

// Builds the per-link update for one file: hrefs follow moved targets (and the file's own move), and a
// link whose text was the renamed page's old title takes the new title.
function linkRewriterFor(event: PathsMovedEvent, previousSourcePath: string, nextSourcePath: string) {
  return (link: MarkdownLink): MarkdownLink | null => {
    if (isExternalHref(link.href)) return null;
    const previousTarget = resolveLinkTarget(previousSourcePath, link.href);
    if (!previousTarget) return null;
    const nextTarget = movedPathOf(event.moves, previousTarget);
    const nextHref = linkHrefBetween(nextSourcePath, nextTarget);
    const href = nextHref === null ? link.href : `${nextHref}${hrefSuffix(link.href)}`;
    const { retitled } = event;
    const isRetitledLabel = retitled !== undefined && isSamePath(nextTarget, retitled.filePath) && link.label === retitled.previousTitle;
    const label = isRetitledLabel ? retitled.nextTitle : link.label;
    return href === link.href && label === link.label ? null : { label, href };
  };
}

function isAffected(event: PathsMovedEvent, sourcePath: string, entry: IndexedPage): boolean {
  if (entry.targets.length === 0) return false;
  if (movedPathOf(event.moves, sourcePath) !== toPosixPath(sourcePath)) return true;
  return entry.targets.some((target) => {
    const nextTarget = movedPathOf(event.moves, target);
    return nextTarget !== toPosixPath(target) || (event.retitled !== undefined && isSamePath(nextTarget, event.retitled.filePath));
  });
}

async function rewriteFileLinks(filePath: string, rewriteLink: (link: MarkdownLink) => MarkdownLink | null): Promise<void> {
  const fileText = await fileSystem.readTextFile(filePath);
  const nextText = rewriteMarkdownLinks(fileText, rewriteLink);
  if (nextText !== fileText) await fileSystem.writeTextFile(filePath, nextText);
  // The listing's modification time for this file is now stale, so its index entry is refreshed directly.
  await reindexFile(filePath);
  const openTab = findTabByPath(filePath);
  if (openTab) rewriteTabLinks(openTab.id, rewriteLink);
}

// Keeps every link pointing at the same page after pages move or are renamed, in files and open tabs.
export async function rewriteLinksAfterMove(event: PathsMovedEvent): Promise<void> {
  for (const [previousSourcePath, entry] of currentLinkIndex()) {
    if (!isAffected(event, previousSourcePath, entry)) continue;
    const nextSourcePath = movedPathOf(event.moves, previousSourcePath);
    try {
      await rewriteFileLinks(nextSourcePath, linkRewriterFor(event, previousSourcePath, nextSourcePath));
    } catch (error) {
      notifyError(error, `Could not update the links in ${nextSourcePath}.`);
    }
  }
}

// What links mean in the app: describes a link for styling and tooltips, and opens it (browser for
// web links, a tab for pages, creating a missing page where the link points, and the system's
// default app for attached files).

import { fileSystem, platformShell } from '../../adapters';
import { isAttachmentHref } from '../../core/attachmentFiles';
import { isExternalHref, resolveLinkTarget } from '../../core/linkPaths';
import { getBaseName, getDirName, hasMarkdownExtension, stripMarkdownExtension, toPosixPath } from '../../core/paths';
import type { LinkDescription } from '../editor';
import { notify, notifyError } from '../notifications';
import { createPageAtPath, findVaultOfPath, locatePage, vaultStore, type LocatedPage } from '../vault';
import { isSubPageOf, openFileInTab, openVaultPage } from './pageActions';

function relativePathIn(rootPath: string, filePath: string): string {
  return toPosixPath(filePath).slice(toPosixPath(rootPath).replace(/\/+$/, '').length + 1);
}

// "Vault / Parent / Page", the way a link's destination is shown in its tooltip.
function pageLocation({ vault, page }: LocatedPage): string {
  const pages = vaultStore.getState().pagesByVaultId[vault.id] ?? [];
  const parentTitles: string[] = [];
  for (let folder = getDirName(page.relativePath); folder; folder = getDirName(folder)) {
    parentTitles.unshift(pages.find((candidate) => candidate.relativePath === `${folder}.md`)?.title ?? getBaseName(folder));
  }
  return [vault.name, ...parentTitles, page.title].join(' / ');
}

export function describeLink(href: string, sourceFilePath: string): LinkDescription {
  if (isExternalHref(href)) return { kind: 'web', destination: `${href} (opens in your browser)` };
  const targetPath = resolveLinkTarget(sourceFilePath, href);
  if (targetPath && isAttachmentHref(href)) return { kind: 'page', destination: `${getBaseName(targetPath)} (opens in its default app)` };
  const target = targetPath ? locatePage(targetPath) : null;
  if (!target) {
    const canCreate = targetPath !== null && hasMarkdownExtension(targetPath) && findVaultOfPath(targetPath) !== null;
    return { kind: 'missing', destination: canCreate ? 'This page does not exist yet. Click to create it.' : 'This file could not be found.' };
  }
  const source = locatePage(sourceFilePath);
  const isSubPage = source?.vault.id === target.vault.id && isSubPageOf(target.page.relativePath, source.page.relativePath);
  return { kind: isSubPage ? 'subpage' : 'page', destination: pageLocation(target) };
}

async function openMissingTarget(targetPath: string, label: string): Promise<void> {
  const isExisting = await fileSystem.pathExists(targetPath);
  if (isExisting && !hasMarkdownExtension(targetPath)) {
    await platformShell.openFileExternally(targetPath);
    return;
  }
  if (isExisting) {
    openFileInTab(targetPath);
    return;
  }
  const vault = findVaultOfPath(targetPath);
  if (!vault || !hasMarkdownExtension(targetPath)) {
    notify('The linked file could not be found.', 'error');
    return;
  }
  const title = label.trim() || stripMarkdownExtension(getBaseName(targetPath));
  openVaultPage(await createPageAtPath(vault, relativePathIn(vault.rootPath, targetPath), title));
}

// Web links open in the browser; page links open in a tab, and a missing page is created where the link points.
export async function openLink(href: string, sourceFilePath: string, label: string): Promise<void> {
  if (isExternalHref(href)) {
    window.open(href, '_blank', 'noopener');
    return;
  }
  const targetPath = resolveLinkTarget(sourceFilePath, href);
  if (!targetPath) return;
  const target = locatePage(targetPath);
  if (target) {
    openVaultPage(target.page);
    return;
  }
  try {
    await openMissingTarget(targetPath, label);
  } catch (error) {
    notifyError(error, 'Could not open the linked page.');
  }
}

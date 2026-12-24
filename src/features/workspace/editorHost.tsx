// The EditorHost given to every editor: wires the editor to vaults, the link picker, links,
// backlinks, and each vault's attachments folder, so the editor feature stays independent of them.

import { ATTACHMENTS_FOLDER_NAME } from '../../core/attachmentFiles';
import { joinPath, pageTitleFromPath } from '../../core/paths';
import type { AttachmentLocation } from '../attachments';
import type { EditorHost } from '../editor';
import { requestLinkTarget } from '../link-picker';
import { notifyError } from '../notifications';
import { findVaultOfPath, locatePage, renamePage, vaultStore } from '../vault';
import { describeLink, openLink } from './linkActions';
import { createSubPage } from './pageActions';
import { PageFooter } from './PageFooter';

async function renamePageAtPath(filePath: string, title: string): Promise<void> {
  const located = locatePage(filePath);
  if (!located) return;
  try {
    await renamePage(located.page, title);
  } catch (error) {
    notifyError(error, `Could not rename "${located.page.title}".`);
  }
}

function subscribeToLinkTargets(listener: () => void): () => void {
  let previousPages = vaultStore.getState().pagesByVaultId;
  return vaultStore.subscribe(() => {
    const nextPages = vaultStore.getState().pagesByVaultId;
    if (nextPages === previousPages) return;
    previousPages = nextPages;
    listener();
  });
}

function attachmentLocationFor(filePath: string): AttachmentLocation | null {
  const vault = findVaultOfPath(filePath);
  return vault ? { vaultRootPath: vault.rootPath, folderPath: joinPath(vault.rootPath, ATTACHMENTS_FOLDER_NAME) } : null;
}

// What the editor needs from the rest of the app, wired once so the editor feature stays independent.
export const editorHost: EditorHost = {
  describeFile: (filePath) => {
    const located = locatePage(filePath);
    if (located) return { isVaultPage: true, title: located.page.title };
    return { isVaultPage: findVaultOfPath(filePath) !== null, title: pageTitleFromPath(filePath) };
  },
  renamePage: renamePageAtPath,
  describeLink,
  openLink: (href, sourceFilePath, label) => void openLink(href, sourceFilePath, label),
  pickLinkTarget: requestLinkTarget,
  createSubPage,
  subscribeToLinkTargets,
  attachmentLocationFor,
  renderPageFooter: (tabId) => <PageFooter tabId={tabId} />,
};

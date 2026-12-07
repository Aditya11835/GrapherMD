import { fileSystem } from '../../adapters';
import { isPathInside, isSamePath } from '../../core/paths';
import { documentStore, moveActiveFilePath, reopenActiveDocument, setActiveFilePath } from '../document';
import { saveActiveDocument, saveActiveDocumentAs } from '../editor';
import { notify } from '../notifications';
import { runGuarded } from '../unsaved-guard';
import { refreshPages, refreshVaultList, switchVault, vaultStore } from '../vault';

function findPageInActiveVault(filePath: string) {
  return vaultStore.getState().pages.find((page) => isSamePath(page.path, filePath));
}

// A file inside one of the vaults opens as that vault's page; anything else opens on its own.
async function openFileAtPath(filePath: string): Promise<void> {
  const owningVault = vaultStore.getState().vaults.find((vault) => isPathInside(vault.rootPath, filePath));
  if (owningVault && owningVault.id !== vaultStore.getState().activeVault?.id) await switchVault(owningVault.id);
  setActiveFilePath(findPageInActiveVault(filePath)?.path ?? filePath);
}

export async function openExternalFile(): Promise<void> {
  const pickedPath = await fileSystem.showOpenMarkdownDialog();
  if (!pickedPath) return;
  await runGuarded(() => openFileAtPath(pickedPath));
}

export async function saveDocument(): Promise<void> {
  if (!(await saveActiveDocument())) return;
  const { activeFilePath } = documentStore.getState();
  if (vaultStore.getState().activeVault && activeFilePath && !findPageInActiveVault(activeFilePath)) await refreshPages();
}

export async function saveDocumentAs(): Promise<void> {
  const savedPath = await saveActiveDocumentAs();
  if (!savedPath || !vaultStore.getState().activeVault) return;
  await refreshPages();
  const savedPage = findPageInActiveVault(savedPath);
  if (savedPage) moveActiveFilePath(savedPage.path);
}

async function reloadFromDisk(): Promise<void> {
  await refreshVaultList();
  if (vaultStore.getState().activeVault) await refreshPages();
  const { activeFilePath } = documentStore.getState();
  if (!activeFilePath) return;
  if (await fileSystem.pathExists(activeFilePath)) {
    reopenActiveDocument();
    return;
  }
  setActiveFilePath(null);
  notify('The open page no longer exists on disk, so it was closed.');
}

// Reloads the vault tree and the open file from disk.
export async function refreshWorkspace(): Promise<void> {
  await runGuarded(reloadFromDisk);
}

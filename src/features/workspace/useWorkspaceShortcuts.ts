import { useEffect } from 'react';
import { platformShell } from '../../adapters';
import { createAndOpenPage } from './pageActions';
import { openExternalFile, refreshWorkspace, saveDocument, saveDocumentAs } from './fileActions';
import { isSidebarCollapsed, startRenamingPage } from '../sidebar';
import { vaultStore } from '../vault';

type ShortcutAction = () => void | Promise<void>;

const isMac = platformShell.platform === 'darwin';

async function createPageFromShortcut(): Promise<void> {
  if (!vaultStore.getState().activeVault) return;
  const createdPage = await createAndOpenPage();
  // A collapsed sidebar is inert, so the rename field could not take focus there.
  if (createdPage && !isSidebarCollapsed()) startRenamingPage(createdPage.relativePath);
}

function shortcutFor(event: KeyboardEvent): ShortcutAction | null {
  if (event.key === 'F5') return refreshWorkspace;
  const isPrimaryModifierPressed = isMac ? event.metaKey : event.ctrlKey;
  if (!isPrimaryModifierPressed || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === 's') return event.shiftKey ? saveDocumentAs : saveDocument;
  if (event.shiftKey) return null;
  if (key === 'n') return createPageFromShortcut;
  if (key === 'o') return openExternalFile;
  if (key === 'r') return refreshWorkspace;
  return null;
}

// There is no application menu on Windows and Linux, so file shortcuts are handled here.
export function useWorkspaceShortcuts(): void {
  useEffect(() => {
    const runShortcut = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const action = shortcutFor(event);
      if (!action) return;
      event.preventDefault();
      void action();
    };
    window.addEventListener('keydown', runShortcut);
    return () => window.removeEventListener('keydown', runShortcut);
  }, []);
}

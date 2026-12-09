// Saving tabs: Save, Save all, and Save As. Serializes the editor content back to Markdown
// (restoring the title line for vault pages), records the saved state, and announces the save.

import { fileSystem } from '../../adapters';
import { findTab, moveTabToFile, reloadTab, setTabUnsaved, tabsStore } from '../document';
import { notifyError } from '../notifications';
import { editorSessionFor, markSessionSaved } from './editorRegistry';
import { emitFileSaved } from './fileSavedEvents';
import { fileTextFromEditor } from './pageMarkdown';

async function writeTab(tabId: string, filePath: string, title: string, isVaultPage: boolean): Promise<boolean> {
  const session = editorSessionFor(tabId);
  if (!session) return false;
  // The doc is captured before the async write, so typing during the write still counts as unsaved.
  const docAtSave = session.editor.state.doc;
  const fileText = fileTextFromEditor(session.editor.getMarkdown(), session.frontMatter, { isVaultPage, title });
  try {
    await fileSystem.writeTextFile(filePath, fileText);
  } catch (error) {
    notifyError(error, `Could not save "${title}".`);
    return false;
  }
  markSessionSaved(tabId, docAtSave);
  setTabUnsaved(tabId, !session.editor.state.doc.eq(docAtSave));
  emitFileSaved(filePath);
  return true;
}

// Returns false when nothing was saved, so callers can stop instead of losing edits.
export async function saveTab(tabId: string): Promise<boolean> {
  const tab = findTab(tabId);
  const session = editorSessionFor(tabId);
  if (!tab || !session) return false;
  return writeTab(tabId, tab.filePath, tab.title, session.isVaultPage);
}

export async function saveActiveTab(): Promise<boolean> {
  const { activeTabId } = tabsStore.getState();
  return activeTabId ? saveTab(activeTabId) : false;
}

export async function saveTabs(tabIds: Iterable<string>): Promise<boolean> {
  for (const tabId of tabIds) {
    if (!(await saveTab(tabId))) return false;
  }
  return true;
}

// Save As writes the page as it would be saved (title line included) and then edits the new file in the
// same tab. The tab reloads because the new location decides whether the title model applies.
export async function saveActiveTabAs(): Promise<string | null> {
  const { activeTabId } = tabsStore.getState();
  const tab = activeTabId ? findTab(activeTabId) : undefined;
  const session = activeTabId ? editorSessionFor(activeTabId) : undefined;
  if (!tab || !session) return null;
  const targetPath = await fileSystem.showSaveMarkdownDialog(tab.filePath);
  if (!targetPath || !(await writeTab(tab.id, targetPath, tab.title, session.isVaultPage))) return null;
  moveTabToFile(tab.id, targetPath, tab.title);
  reloadTab(tab.id);
  return targetPath;
}

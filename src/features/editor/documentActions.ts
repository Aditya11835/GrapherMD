// Saving tabs: Save, Save all, Save As, and autosave. Serializes the editor content back to Markdown
// (restoring the title line for vault pages), records the saved state, and announces the save.
// Writes for one tab run one at a time, so an older save can never land after a newer one.

import { fileSystem } from '../../adapters';
import { findTab, moveTabToFile, reloadTab, setTabUnsaved, tabsStore } from '../document';
import { notifyError } from '../notifications';
import { isAutosaveEnabled } from './autosavePreference';
import { editorSessionFor, markSessionSaved } from './editorRegistry';
import { emitFileSaved } from './fileSavedEvents';
import { fileTextFromEditor } from './pageMarkdown';

interface WriteOptions {
  // Save As writes to a new path; every other save writes to the tab's current file.
  targetPath?: string;
  shouldNotifyError: boolean;
  // Autosave only updates files that exist, so it never brings back a page that was just moved,
  // renamed, or binned while the save waited.
  shouldRequireExistingFile: boolean;
}

const queuedWritesByTabId = new Map<string, Promise<boolean>>();
const tabsWithFailedAutosave = new Set<string>();

function queueWrite(tabId: string, write: () => Promise<boolean>): Promise<boolean> {
  const previousWrite = queuedWritesByTabId.get(tabId) ?? Promise.resolve(true);
  const nextWrite = previousWrite.then(write);
  queuedWritesByTabId.set(tabId, nextWrite);
  void nextWrite.then(() => {
    if (queuedWritesByTabId.get(tabId) === nextWrite) queuedWritesByTabId.delete(tabId);
  });
  return nextWrite;
}

// Reads the tab when the write starts, not when it was queued, so a rename in between is followed.
async function writeTab(tabId: string, { targetPath, shouldNotifyError, shouldRequireExistingFile }: WriteOptions): Promise<boolean> {
  const tab = findTab(tabId);
  const session = editorSessionFor(tabId);
  if (!tab || !session) return false;
  const filePath = targetPath ?? tab.filePath;
  // The doc is captured before the async write, so typing during the write still counts as unsaved.
  const docAtSave = session.editor.state.doc;
  const fileText = fileTextFromEditor(session.editor.getMarkdown(), session.frontMatter, { isVaultPage: session.isVaultPage, title: tab.title });
  try {
    if (shouldRequireExistingFile && !(await fileSystem.pathExists(filePath))) return false;
    await fileSystem.writeTextFile(filePath, fileText);
  } catch (error) {
    if (shouldNotifyError) notifyError(error, `Could not save "${tab.title}".`);
    return false;
  }
  markSessionSaved(tabId, docAtSave);
  setTabUnsaved(tabId, !session.editor.state.doc.eq(docAtSave));
  emitFileSaved(filePath);
  return true;
}

// Returns false when nothing was saved, so callers can stop instead of losing edits.
export async function saveTab(tabId: string): Promise<boolean> {
  const isSaved = await queueWrite(tabId, () => writeTab(tabId, { shouldNotifyError: true, shouldRequireExistingFile: false }));
  if (isSaved) tabsWithFailedAutosave.delete(tabId);
  return isSaved;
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

// Saves a tab whose text differs from its file, unless autosave is turned off. A failure is reported
// once, not on every pause in typing; the tab keeps its unsaved mark so closing it still asks.
export async function autosaveTab(tabId: string): Promise<boolean> {
  const session = editorSessionFor(tabId);
  if (!session || !isAutosaveEnabled()) return false;
  if (session.editor.state.doc.eq(session.savedDoc)) {
    setTabUnsaved(tabId, false);
    return true;
  }
  const shouldNotifyError = !tabsWithFailedAutosave.has(tabId);
  const isSaved = await queueWrite(tabId, () => writeTab(tabId, { shouldNotifyError, shouldRequireExistingFile: true }));
  if (isSaved) tabsWithFailedAutosave.delete(tabId);
  else tabsWithFailedAutosave.add(tabId);
  return isSaved;
}

export async function autosaveTabs(tabIds: Iterable<string>): Promise<void> {
  await Promise.all(Array.from(tabIds, (tabId) => autosaveTab(tabId)));
}

// Save As writes the page as it would be saved (title line included) and then edits the new file in the
// same tab. The tab reloads because the new location decides whether the title model applies.
export async function saveActiveTabAs(): Promise<string | null> {
  const { activeTabId } = tabsStore.getState();
  const tab = activeTabId ? findTab(activeTabId) : undefined;
  if (!tab || !editorSessionFor(tab.id)) return null;
  const targetPath = await fileSystem.showSaveMarkdownDialog(tab.filePath);
  if (!targetPath) return null;
  const isSaved = await queueWrite(tab.id, () => writeTab(tab.id, { targetPath, shouldNotifyError: true, shouldRequireExistingFile: false }));
  if (!isSaved) return null;
  moveTabToFile(tab.id, targetPath, tab.title);
  reloadTab(tab.id);
  return targetPath;
}

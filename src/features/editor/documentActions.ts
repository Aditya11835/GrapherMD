import { fileSystem } from '../../adapters';
import { joinMarkdownFile } from '../../core/markdownFile';
import { documentStore, moveActiveFilePath, setHasUnsavedChanges } from '../document';
import { notifyError } from '../notifications';
import { activeEditorStore, markDocumentSaved } from './activeEditorStore';

async function writeEditorContent(filePath: string): Promise<boolean> {
  const { editor, frontMatter } = activeEditorStore.getState();
  if (!editor) return false;
  // The doc is captured before the async write, so typing during the write still counts as unsaved.
  const docAtSave = editor.state.doc;
  const fileText = joinMarkdownFile({ frontMatter, body: editor.getMarkdown() });
  try {
    await fileSystem.writeTextFile(filePath, fileText);
  } catch (error) {
    notifyError(error, 'Could not save this page.');
    return false;
  }
  markDocumentSaved(docAtSave);
  setHasUnsavedChanges(!editor.state.doc.eq(docAtSave));
  return true;
}

// Returns false when nothing could be saved, so guarded actions stop instead of discarding edits.
export async function saveActiveDocument(): Promise<boolean> {
  const { activeFilePath } = documentStore.getState();
  if (!activeFilePath) return false;
  return writeEditorContent(activeFilePath);
}

// Writes to a new file and keeps editing that file, like Save As in other editors.
export async function saveActiveDocumentAs(): Promise<string | null> {
  const { activeFilePath } = documentStore.getState();
  if (!activeFilePath || !activeEditorStore.getState().editor) return null;
  const targetPath = await fileSystem.showSaveMarkdownDialog(activeFilePath);
  if (!targetPath) return null;
  if (!(await writeEditorContent(targetPath))) return null;
  moveActiveFilePath(targetPath);
  return targetPath;
}

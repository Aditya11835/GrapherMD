// Public API of the workspace feature, which coordinates the other features.

export { editorHost } from './editorHost';
export { openExternalFile, refreshWorkspace, saveDocument, saveDocumentAs } from './fileActions';
export { createAndOpenPage, openFileInTab, openVaultPage, requestVaultSwitch } from './pageActions';
export { usePageEditTimes } from './usePageEditTimes';
export { useTabSession } from './tabSession';
export { useActiveDocumentInfo, type ActiveDocumentInfo } from './useActiveDocumentInfo';
export { useWorkspaceShortcuts } from './useWorkspaceShortcuts';

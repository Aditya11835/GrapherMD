// Public API of the unsaved-changes guard.

export { UnsavedChangesDialog } from './UnsavedChangesDialog';
export { confirmCloseTabs, registerCloseTask, requestCloseTab, requestCloseTabs, useWindowCloseGuard } from './unsavedGuard';
export type { UnsavedChoice } from './unsavedGuard';

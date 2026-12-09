// Public API of the editor feature.

export { PageEditor } from './PageEditor';
export { saveActiveTab, saveActiveTabAs, saveTab, saveTabs } from './documentActions';
export { editorSessionFor, useActiveEditor } from './editorRegistry';
export { onFileSaved } from './fileSavedEvents';
export { REFRESH_LINKS_META } from './linkBehavior';
export type { EditorFileInfo, EditorHost, LinkDescription, LinkKind, LinkPickerRequest, LinkPickerResult, LinkTarget } from './types';
export { rewriteTabLinks } from './rewriteTabLinks';

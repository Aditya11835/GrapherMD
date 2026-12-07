// Header above the editor: sidebar toggle, undo and redo, breadcrumb title, save, theme, and full
// screen controls.

import { IconButton, SaveIcon } from '../../components';
import { SidebarToggle } from '../sidebar';
import { ThemeToggle } from '../theme';
import { saveDocument, useActiveDocumentInfo } from '../workspace';
import { DocumentTitle } from './DocumentTitle';
import { FullScreenToggle } from './FullScreenToggle';
import { HistoryButtons } from './HistoryButtons';
import { shortcutLabel } from './shortcutLabel';
import './toolbar.css';

export function WorkspaceHeader() {
  const documentInfo = useActiveDocumentInfo();

  return (
    <header className="workspace-header">
      <div className="workspace-header__group">
        <SidebarToggle />
        {documentInfo && <HistoryButtons />}
      </div>
      <DocumentTitle documentInfo={documentInfo} />
      <div className="workspace-header__group">
        {documentInfo && (
          <IconButton label={`Save (${shortcutLabel('S')})`} onClick={() => void saveDocument()}>
            <SaveIcon />
          </IconButton>
        )}
        <ThemeToggle />
        <FullScreenToggle />
      </div>
    </header>
  );
}

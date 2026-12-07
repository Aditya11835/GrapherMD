import { pageTitleFromPath } from '../../core/paths';
import { useActiveFilePath } from '../document';
import { SidebarToggle } from '../sidebar';
import { ThemeToggle } from '../theme';
import './toolbar.css';

export function WorkspaceHeader() {
  const activeFilePath = useActiveFilePath();

  return (
    <header className="workspace-header">
      <div className="workspace-header__group">
        <SidebarToggle />
      </div>
      <h1 className="workspace-header__title">{activeFilePath ? pageTitleFromPath(activeFilePath) : ''}</h1>
      <div className="workspace-header__group">
        <ThemeToggle />
      </div>
    </header>
  );
}

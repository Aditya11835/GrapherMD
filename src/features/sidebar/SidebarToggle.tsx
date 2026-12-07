// Toolbar button that collapses or expands the sidebar.

import { IconButton, SidebarIcon } from '../../components';
import { toggleSidebar, useIsSidebarCollapsed } from './sidebarStore';

export function SidebarToggle() {
  const isCollapsed = useIsSidebarCollapsed();
  return (
    <IconButton
      label={isCollapsed ? 'Show sidebar (Ctrl+\\)' : 'Hide sidebar (Ctrl+\\)'}
      aria-expanded={!isCollapsed}
      onClick={toggleSidebar}
    >
      <SidebarIcon />
    </IconButton>
  );
}

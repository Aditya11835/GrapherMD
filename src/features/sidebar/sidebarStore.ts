// Whether the sidebar is collapsed (remembered between sessions) and its keyboard shortcut.

import { useEffect, useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';

const SIDEBAR_STORAGE_KEY = 'sidebar-collapsed';

export const sidebarStore = createStore<{ isCollapsed: boolean }>({
  isCollapsed: localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true',
});

export function toggleSidebar(): void {
  const isCollapsed = !sidebarStore.getState().isCollapsed;
  localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
  sidebarStore.setState({ isCollapsed });
}

export const isSidebarCollapsed = () => sidebarStore.getState().isCollapsed;
const selectIsCollapsed = isSidebarCollapsed;

export function useIsSidebarCollapsed(): boolean {
  return useSyncExternalStore(sidebarStore.subscribe, selectIsCollapsed);
}

export function useSidebarShortcut(): void {
  useEffect(() => {
    const toggleOnShortcut = (event: KeyboardEvent) => {
      const isModifierPressed = event.ctrlKey || event.metaKey;
      if (!isModifierPressed || event.key !== '\\') return;
      event.preventDefault();
      toggleSidebar();
    };
    window.addEventListener('keydown', toggleOnShortcut);
    return () => window.removeEventListener('keydown', toggleOnShortcut);
  }, []);
}

// The sidebar's width: set by dragging its edge, remembered between sessions, and applied as the
// --sidebar-width variable that the title bar follows too. index.html applies the stored width
// before first paint, so the storage key must match there.

import { useEffect } from 'react';

const SIDEBAR_WIDTH_KEY = 'sidebar-width';
export const DEFAULT_SIDEBAR_WIDTH = 260;
export const MIN_SIDEBAR_WIDTH = 180;
const MAX_SIDEBAR_WIDTH = 640;
// The editor always keeps at least this much room beside the sidebar.
const MIN_WORKSPACE_WIDTH = 360;

export function maxSidebarWidth(): number {
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_WORKSPACE_WIDTH));
}

function clampSidebarWidth(width: number): number {
  return Math.round(Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), maxSidebarWidth()));
}

export function storedSidebarWidth(): number {
  const storedWidth = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
  return Number.isFinite(storedWidth) && storedWidth > 0 ? storedWidth : DEFAULT_SIDEBAR_WIDTH;
}

// Returns the width actually applied, after keeping it within its limits.
export function applySidebarWidth(width: number, shouldRemember: boolean): number {
  const appliedWidth = clampSidebarWidth(width);
  document.documentElement.style.setProperty('--sidebar-width', `${appliedWidth}px`);
  if (shouldRemember) localStorage.setItem(SIDEBAR_WIDTH_KEY, String(appliedWidth));
  return appliedWidth;
}

// A narrower window shrinks the sidebar for now; the remembered width comes back when there is room.
export function useSidebarWidth(): void {
  useEffect(() => {
    const fitToWindow = () => applySidebarWidth(storedSidebarWidth(), false);
    fitToWindow();
    window.addEventListener('resize', fitToWindow);
    return () => window.removeEventListener('resize', fitToWindow);
  }, []);
}

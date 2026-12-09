// Opens the app's right-click menu for text fields and for selected read-only text anywhere in the
// window. The editor opens its own menu first; presses on the open menu itself are ignored.

import { useEffect } from 'react';
import { openContextMenu } from './contextMenuStore';
import type { ContextMenuTarget, TextField } from './types';

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'url', 'email', 'tel']);

function textFieldOf(element: EventTarget | null): TextField | null {
  if (element instanceof HTMLTextAreaElement) return element;
  if (element instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(element.type)) return element;
  return null;
}

// The field is focused when this runs, so the browser can say whether it has anything to undo.
function targetFor(event: MouseEvent): ContextMenuTarget | null {
  const field = textFieldOf(event.target);
  if (field) return { kind: 'text-field', field, canUndo: document.queryCommandEnabled('undo'), canRedo: document.queryCommandEnabled('redo') };
  const hasSelectedText = (window.getSelection()?.toString().trim().length ?? 0) > 0;
  return hasSelectedText ? { kind: 'read-only' } : null;
}

export function useFieldContextMenu(menuSelector: string): void {
  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const isOnOpenMenu = event.target instanceof Element && event.target.closest(menuSelector) !== null;
      const target = isOnOpenMenu ? null : targetFor(event);
      if (isOnOpenMenu || target) event.preventDefault();
      if (target) openContextMenu({ target, pointerX: event.clientX, pointerY: event.clientY });
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, [menuSelector]);
}

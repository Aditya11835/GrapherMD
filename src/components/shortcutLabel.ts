// Formats keyboard shortcut labels for tooltips and menus (Ctrl on Windows and Linux, Cmd on
// macOS), including Redo, whose key differs by platform.

import { platformShell } from '../adapters';

const isMac = platformShell.platform === 'darwin';
const primaryModifierLabel = isMac ? 'Cmd' : 'Ctrl';

// Both Redo keys work everywhere; the label shows the usual one: Ctrl+Y on Windows, Shift with the
// undo key on macOS and Linux.
const isRedoOnCtrlY = platformShell.platform === 'win32';

export function shortcutLabel(key: string, isShifted = false): string {
  return [primaryModifierLabel, isShifted ? 'Shift' : '', key].filter(Boolean).join('+');
}

export function redoShortcutLabel(): string {
  return isRedoOnCtrlY ? shortcutLabel('Y') : shortcutLabel('Z', true);
}

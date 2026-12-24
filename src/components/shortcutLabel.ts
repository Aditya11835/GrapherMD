// Formats keyboard shortcut labels for tooltips and menus (Ctrl on Windows and Linux, Cmd on
// macOS), including Redo and find and replace, whose keys differ by platform.

import { platformShell } from '../adapters';

const isMac = platformShell.platform === 'darwin';
const primaryModifierLabel = isMac ? 'Cmd' : 'Ctrl';

// Both Redo keys work everywhere; the label shows the usual one: Ctrl+Y on Windows, Shift with the
// undo key on macOS and Linux.
const isRedoOnCtrlY = platformShell.platform === 'win32';

export function shortcutLabel(key: string, isShifted = false): string {
  return [primaryModifierLabel, isShifted ? 'Shift' : '', key].filter(Boolean).join('+');
}

export function altShortcutLabel(key: string): string {
  return `${isMac ? 'Option' : 'Alt'}+${key}`;
}

// Ctrl+Alt+key, or Cmd+Option+key on macOS.
export function primaryAltShortcutLabel(key: string): string {
  return `${primaryModifierLabel}+${altShortcutLabel(key)}`;
}

export function redoShortcutLabel(): string {
  return isRedoOnCtrlY ? shortcutLabel('Y') : shortcutLabel('Z', true);
}

// Cmd+H hides the app on macOS, so find and replace uses Cmd+Option+F there, as in VS Code.
export const isReplaceOnPrimaryOptionF = isMac;

export function replaceShortcutLabel(): string {
  return isReplaceOnPrimaryOptionF ? 'Cmd+Option+F' : shortcutLabel('H');
}

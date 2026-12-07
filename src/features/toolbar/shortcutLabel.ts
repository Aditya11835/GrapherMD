// Formats keyboard shortcut labels for tooltips (Ctrl on Windows and Linux, Cmd on macOS).

import { platformShell } from '../../adapters';

const primaryModifierLabel = platformShell.platform === 'darwin' ? 'Cmd' : 'Ctrl';

export function shortcutLabel(key: string, isShifted = false): string {
  return [primaryModifierLabel, isShifted ? 'Shift' : '', key].filter(Boolean).join('+');
}

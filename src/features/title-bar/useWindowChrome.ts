// Keeps the window chrome in step with the app: records the frame state (for the thin window edge)
// and sends the theme's colors to the native window buttons.

import { useEffect } from 'react';
import { platformShell, type WindowFrameState } from '../../adapters';
import { useTheme } from '../theme';

function showFrameState(frameState: WindowFrameState): void {
  document.documentElement.dataset.windowFrame = frameState;
}

async function loadFrameState(): Promise<void> {
  showFrameState(await platformShell.getWindowFrameState());
}

// The native window buttons sit over the themed title bar, so they take its colors on every theme change.
function sendTitleBarColors(): void {
  const rootStyles = getComputedStyle(document.documentElement);
  platformShell.setTitleBarColors({
    background: rootStyles.getPropertyValue('--surface').trim(),
    symbols: rootStyles.getPropertyValue('--text').trim(),
  });
}

export function useWindowChrome(): void {
  const theme = useTheme();

  useEffect(() => {
    document.documentElement.dataset.platform = platformShell.platform;
    void loadFrameState();
    return platformShell.onWindowFrameStateChange(showFrameState);
  }, []);

  useEffect(() => sendTitleBarColors(), [theme]);
}

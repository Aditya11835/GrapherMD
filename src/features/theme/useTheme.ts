// React hook that subscribes to the current theme.

import { useSyncExternalStore } from 'react';
import { themeStore } from './themeStore';
import type { ThemeName } from './types';

const selectTheme = () => themeStore.getState().theme;

export function useTheme(): ThemeName {
  return useSyncExternalStore(themeStore.subscribe, selectTheme);
}

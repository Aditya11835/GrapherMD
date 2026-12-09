// The default theme setting: which theme the app opens with (dark, light, or the system's). Choosing
// one also switches every open window to it now. Read before first paint by index.html.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import { setTheme } from './themeStore';
import type { DefaultThemeChoice, ThemeName } from './types';

// Must match the pre-paint script in index.html.
const DEFAULT_THEME_STORAGE_KEY = 'default-theme';
const DEFAULT_THEME_CHOICES: readonly DefaultThemeChoice[] = ['dark', 'light', 'system'];

function parseDefaultTheme(storedValue: string | null): DefaultThemeChoice {
  return DEFAULT_THEME_CHOICES.find((choice) => choice === storedValue) ?? 'dark';
}

const defaultThemeStore = createStore<{ choice: DefaultThemeChoice }>({
  choice: parseDefaultTheme(localStorage.getItem(DEFAULT_THEME_STORAGE_KEY)),
});

function resolveTheme(choice: DefaultThemeChoice): ThemeName {
  if (choice !== 'system') return choice;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function setDefaultTheme(choice: DefaultThemeChoice): void {
  localStorage.setItem(DEFAULT_THEME_STORAGE_KEY, choice);
  defaultThemeStore.setState({ choice });
  setTheme(resolveTheme(choice));
}

window.addEventListener('storage', (event) => {
  if (event.key === DEFAULT_THEME_STORAGE_KEY) defaultThemeStore.setState({ choice: parseDefaultTheme(event.newValue) });
});

const selectDefaultTheme = () => defaultThemeStore.getState().choice;

export function useDefaultTheme(): DefaultThemeChoice {
  return useSyncExternalStore(defaultThemeStore.subscribe, selectDefaultTheme);
}

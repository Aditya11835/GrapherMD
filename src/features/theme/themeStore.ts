// Current theme (dark or light), saved between sessions and applied to the document root with a
// short transition.

import { createStore } from '../../core/createStore';
import type { ThemeName } from './types';

// Must match the pre-paint script in index.html.
const THEME_STORAGE_KEY = 'theme';
const THEME_TRANSITION_CLASS = 'is-theme-transitioning';
const THEME_TRANSITION_MS = 220;

function readStoredTheme(): ThemeName {
  return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
}

export const themeStore = createStore<{ theme: ThemeName }>({ theme: readStoredTheme() });

let themeTransitionTimer: number | undefined;

function playThemeTransition(rootElement: HTMLElement): void {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;
  window.clearTimeout(themeTransitionTimer);
  rootElement.classList.add(THEME_TRANSITION_CLASS);
  themeTransitionTimer = window.setTimeout(
    () => rootElement.classList.remove(THEME_TRANSITION_CLASS),
    THEME_TRANSITION_MS,
  );
}

export function setTheme(theme: ThemeName): void {
  const rootElement = document.documentElement;
  playThemeTransition(rootElement);
  rootElement.dataset.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  themeStore.setState({ theme });
}

export function toggleTheme(): void {
  setTheme(themeStore.getState().theme === 'dark' ? 'light' : 'dark');
}

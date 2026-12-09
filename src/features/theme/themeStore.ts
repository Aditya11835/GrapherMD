// Current theme (dark or light), applied to the document root with a short transition. The theme
// the app opens with comes from the default theme setting (see index.html); later switches last
// for the session, and every open window follows them.

import { createStore } from '../../core/createStore';
import type { ThemeName } from './types';

// Must match the pre-paint script in index.html. Shared by every window of the app, whose
// 'storage' events keep them in step.
const THEME_STORAGE_KEY = 'theme';
const THEME_TRANSITION_CLASS = 'is-theme-transitioning';
const THEME_TRANSITION_MS = 220;

function themeOnDocument(): ThemeName {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export const themeStore = createStore<{ theme: ThemeName }>({ theme: themeOnDocument() });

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

function showTheme(theme: ThemeName): void {
  if (theme === themeStore.getState().theme) return;
  const rootElement = document.documentElement;
  playThemeTransition(rootElement);
  rootElement.dataset.theme = theme;
  themeStore.setState({ theme });
}

export function setTheme(theme: ThemeName): void {
  showTheme(theme);
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

export function toggleTheme(): void {
  setTheme(themeStore.getState().theme === 'dark' ? 'light' : 'dark');
}

// Fires only for changes made in another window.
window.addEventListener('storage', (event) => {
  if (event.key !== THEME_STORAGE_KEY) return;
  showTheme(event.newValue === 'light' ? 'light' : 'dark');
});

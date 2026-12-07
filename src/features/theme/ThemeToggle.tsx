// Toolbar button that switches between the dark and light themes.

import { IconButton, MoonIcon, SunIcon } from '../../components';
import { toggleTheme } from './themeStore';
import { useTheme } from './useTheme';

export function ThemeToggle() {
  const theme = useTheme();
  const isDark = theme === 'dark';

  return (
    <IconButton label={isDark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
      {isDark ? <SunIcon /> : <MoonIcon />}
    </IconButton>
  );
}

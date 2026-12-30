// Control for the default theme setting: a three-way choice between Dark, Light, and System.

import { setDefaultTheme, useDefaultTheme, type DefaultThemeChoice } from '../theme';
import { SegmentedChoice, type SegmentedOption } from './SegmentedChoice';

const THEME_OPTIONS: readonly SegmentedOption<DefaultThemeChoice>[] = [
  { choice: 'dark', label: 'Dark' },
  { choice: 'light', label: 'Light' },
  { choice: 'system', label: 'System' },
];

export function DefaultThemeSetting() {
  return <SegmentedChoice label="Default theme" options={THEME_OPTIONS} selectedChoice={useDefaultTheme()} onSelect={setDefaultTheme} />;
}

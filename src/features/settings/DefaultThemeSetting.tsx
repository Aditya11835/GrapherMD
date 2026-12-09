// Control for the default theme setting: a three-way choice between Dark, Light, and System, with
// arrow keys moving the choice as in any radio group.

import type { KeyboardEvent } from 'react';
import { setDefaultTheme, useDefaultTheme, type DefaultThemeChoice } from '../theme';

const THEME_OPTIONS: readonly { choice: DefaultThemeChoice; label: string }[] = [
  { choice: 'dark', label: 'Dark' },
  { choice: 'light', label: 'Light' },
  { choice: 'system', label: 'System' },
];

const ARROW_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

export function DefaultThemeSetting() {
  const selectedChoice = useDefaultTheme();

  const moveChoice = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = ARROW_STEPS[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const selectedIndex = THEME_OPTIONS.findIndex(({ choice }) => choice === selectedChoice);
    const nextOption = THEME_OPTIONS[(selectedIndex + step + THEME_OPTIONS.length) % THEME_OPTIONS.length];
    if (!nextOption) return;
    setDefaultTheme(nextOption.choice);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-choice="${nextOption.choice}"]`)?.focus();
  };

  return (
    <div className="segmented-choice" role="radiogroup" aria-label="Default theme" onKeyDown={moveChoice}>
      {THEME_OPTIONS.map(({ choice, label }) => {
        const isSelected = choice === selectedChoice;
        return (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            data-choice={choice}
            className="segmented-choice__option"
            onClick={() => setDefaultTheme(choice)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

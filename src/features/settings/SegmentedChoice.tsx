// A row of mutually exclusive options for a setting, as one radio group: click to choose, or move
// the choice with the arrow keys. Used by the default theme and auto-sync settings.

import type { KeyboardEvent } from 'react';

export interface SegmentedOption<Choice extends string> {
  choice: Choice;
  label: string;
}

interface SegmentedChoiceProps<Choice extends string> {
  label: string;
  options: readonly SegmentedOption<Choice>[];
  selectedChoice: Choice;
  onSelect: (choice: Choice) => void;
}

const ARROW_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

export function SegmentedChoice<Choice extends string>({ label, options, selectedChoice, onSelect }: SegmentedChoiceProps<Choice>) {
  const moveChoice = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = ARROW_STEPS[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const selectedIndex = options.findIndex(({ choice }) => choice === selectedChoice);
    const nextOption = options[(selectedIndex + step + options.length) % options.length];
    if (!nextOption) return;
    onSelect(nextOption.choice);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-choice="${nextOption.choice}"]`)?.focus();
  };

  return (
    <div className="segmented-choice" role="radiogroup" aria-label={label} onKeyDown={moveChoice}>
      {options.map(({ choice, label: optionLabel }) => {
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
            onClick={() => onSelect(choice)}
          >
            {optionLabel}
          </button>
        );
      })}
    </div>
  );
}

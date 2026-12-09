// Side navigation of the settings window: a search field at the top, then each section's label
// with its categories. While searching, only categories with a matching setting are listed.

import type { KeyboardEvent, Ref } from 'react';
import { SearchIcon } from '../../components';
import type { SettingsSection } from './types';

interface SettingsNavProps {
  sections: readonly SettingsSection[];
  selectedCategoryId: string | null;
  query: string;
  searchInputRef: Ref<HTMLInputElement>;
  onQueryChange: (query: string) => void;
  onSelectCategory: (categoryId: string) => void;
}

export function SettingsNav({ sections, selectedCategoryId, query, searchInputRef, onQueryChange, onSelectCategory }: SettingsNavProps) {
  const clearOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape' || query === '') return;
    event.preventDefault();
    onQueryChange('');
  };

  return (
    <nav className="settings-nav" aria-label="Settings categories">
      <label className="settings-search">
        <SearchIcon />
        <input
          ref={searchInputRef}
          type="search"
          placeholder="Search settings..."
          aria-label="Search settings"
          spellCheck={false}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={clearOnEscape}
        />
      </label>
      {sections.map((section) => (
        <div key={section.label} className="settings-nav__section">
          <h2 className="settings-nav__label">{section.label}</h2>
          {section.categories.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className="settings-nav__item"
              aria-current={id === selectedCategoryId ? 'page' : undefined}
              onClick={() => onSelectCategory(id)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}

// The settings window's content: a themed title bar, the side navigation with search, and either
// the selected category's settings or every setting matching the search. Ctrl+F (Cmd+F) jumps to
// the search field. Opens at the category asked for (such as Sync, from the sync setup prompt).

import { useEffect, useMemo, useRef, useState } from 'react';
import { platformShell } from '../../adapters';
import { useWindowChrome } from '../title-bar';
import { FIRST_CATEGORY_ID, SETTINGS_SECTIONS } from './settingsCatalog';
import { SettingsNav } from './SettingsNav';
import { SettingsPanel } from './SettingsPanel';
import { filterSettings } from './settingsSearch';
import type { SettingsSection } from './types';
import './settings.css';
import './settings-window.css';
import './sync-settings.css';

const categoryIds = SETTINGS_SECTIONS.flatMap((section) => section.categories.map((category) => category.id));

function initialCategoryId(): string {
  const requestedId = new URLSearchParams(window.location.search).get('category');
  return requestedId && categoryIds.includes(requestedId) ? requestedId : FIRST_CATEGORY_ID;
}

function useSearchShortcut(focusSearch: () => void): void {
  useEffect(() => {
    const focusOnShortcut = (event: KeyboardEvent) => {
      const isModifierPressed = event.ctrlKey || event.metaKey;
      if (!isModifierPressed || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'f') return;
      event.preventDefault();
      focusSearch();
    };
    window.addEventListener('keydown', focusOnShortcut);
    return () => window.removeEventListener('keydown', focusOnShortcut);
  }, [focusSearch]);
}

function SearchResults({ sections, query }: { sections: readonly SettingsSection[]; query: string }) {
  const categories = sections.flatMap((section) => section.categories);
  if (categories.length === 0) return <p className="settings-empty">No settings match "{query.trim()}".</p>;
  return categories.map((category) => <SettingsPanel key={category.id} category={category} />);
}

export function SettingsWindow() {
  useWindowChrome();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(initialCategoryId);
  const visibleSections = useMemo(() => filterSettings(SETTINGS_SECTIONS, query), [query]);
  const isSearching = query.trim().length > 0;
  const selectedCategory = SETTINGS_SECTIONS.flatMap((section) => section.categories).find(({ id }) => id === selectedCategoryId);
  useSearchShortcut(useMemo(() => () => searchInputRef.current?.select(), []));

  const selectCategory = (categoryId: string) => {
    setQuery('');
    setSelectedCategoryId(categoryId);
  };
  useEffect(() => platformShell.onShowSettingsCategory((categoryId) => categoryIds.includes(categoryId) && selectCategory(categoryId)), []);

  return (
    <div className="settings-window">
      <header className="settings-title-bar">
        <h1 className="settings-title-bar__title">Settings</h1>
      </header>
      <div className="settings-window__body">
        <SettingsNav
          sections={visibleSections}
          selectedCategoryId={isSearching ? null : selectedCategoryId}
          query={query}
          searchInputRef={searchInputRef}
          onQueryChange={setQuery}
          onSelectCategory={selectCategory}
        />
        <main className="settings-content">
          <div className="settings-content__column">
            {isSearching && <SearchResults sections={visibleSections} query={query} />}
            {!isSearching && selectedCategory && <SettingsPanel category={selectedCategory} />}
          </div>
        </main>
      </div>
    </div>
  );
}

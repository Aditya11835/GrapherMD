// Filters the settings catalog by a search query. Every word of the query must appear in a
// setting's name, description, keywords, or category label; categories with no match are dropped.

import type { SettingDefinition, SettingsCategory, SettingsSection } from './types';

function queryWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

function settingMatches(setting: SettingDefinition, categoryLabel: string, words: readonly string[]): boolean {
  const searchableText = [setting.name, setting.description, categoryLabel, ...setting.keywords].join(' ').toLowerCase();
  return words.every((word) => searchableText.includes(word));
}

function filterCategory(category: SettingsCategory, words: readonly string[]): SettingsCategory | null {
  const matchingSettings = category.settings.filter((setting) => settingMatches(setting, category.label, words));
  return matchingSettings.length > 0 ? { ...category, settings: matchingSettings } : null;
}

export function filterSettings(sections: readonly SettingsSection[], query: string): SettingsSection[] {
  const words = queryWords(query);
  if (words.length === 0) return [...sections];
  return sections
    .map((section) => ({
      ...section,
      categories: section.categories.map((category) => filterCategory(category, words)).filter((category) => category !== null),
    }))
    .filter((section) => section.categories.length > 0);
}

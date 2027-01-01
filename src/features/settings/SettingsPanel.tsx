// The settings of one category as a card of rows: name and description on the left, the control
// on the right. Search results show several of these, each under its category's name.

import type { SettingsCategory } from './types';

export function SettingsPanel({ category }: { category: SettingsCategory }) {
  const headingId = `settings-category-${category.id}`;
  return (
    <section className="settings-panel" aria-labelledby={headingId}>
      <h2 id={headingId} className="settings-panel__heading">{category.label}</h2>
      <div className="settings-card">
        {category.settings.map(({ id, name, description, Control }) => (
          <div key={id} className="setting-row">
            <div className="setting-row__text">
              <h3 className="setting-row__name">{name}</h3>
              <p className="setting-row__description">{description}</p>
            </div>
            {Control && (
              <div className="setting-row__control">
                <Control />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

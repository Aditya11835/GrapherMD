// Shapes of the settings catalog: sections (such as Options) hold categories (such as Appearance),
// and categories hold the individual settings, each with the words search matches against.

import type { ComponentType, SVGProps } from 'react';

export interface SettingDefinition {
  id: string;
  name: string;
  description: string;
  // Extra words a search should find this setting by, beyond its name and description.
  keywords: readonly string[];
  // Left out for rows that only inform, such as notices.
  Control?: ComponentType;
}

export interface SettingsCategory {
  id: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  settings: readonly SettingDefinition[];
}

export interface SettingsSection {
  label: string;
  categories: readonly SettingsCategory[];
}

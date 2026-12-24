// Every setting the settings window shows, grouped into sections and categories. New settings are
// added here; navigation and search pick them up without other changes.

import { FolderIcon, PaletteIcon } from '../../components';
import { AutosaveSetting } from './AutosaveSetting';
import { DefaultThemeSetting } from './DefaultThemeSetting';
import type { SettingsSection } from './types';
import { VaultLocationSetting } from './VaultLocationSetting';

export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  {
    label: 'Options',
    categories: [
      {
        id: 'appearance',
        label: 'Appearance',
        Icon: PaletteIcon,
        settings: [
          {
            id: 'default-theme',
            name: 'Default theme',
            description: 'The theme the app opens with. The theme button in the toolbar still switches it at any time.',
            keywords: ['dark', 'light', 'system', 'color', 'mode'],
            Control: DefaultThemeSetting,
          },
        ],
      },
      {
        id: 'files',
        label: 'Files',
        Icon: FolderIcon,
        settings: [
          {
            id: 'vault-location',
            name: 'Vault location',
            description: 'The folder that holds every vault and the Bin. Changing it moves them all there.',
            keywords: ['folder', 'path', 'directory', 'storage', 'move', 'bin'],
            Control: VaultLocationSetting,
          },
          {
            id: 'autosave',
            name: 'Autosave',
            description: 'Save pages a second after you stop typing and when you switch to another app. When off, pages are saved only with Save, and closing asks about unsaved changes.',
            keywords: ['save', 'automatic', 'auto save', 'unsaved', 'changes', 'write'],
            Control: AutosaveSetting,
          },
        ],
      },
    ],
  },
];

export const FIRST_CATEGORY_ID = SETTINGS_SECTIONS[0]?.categories[0]?.id ?? '';

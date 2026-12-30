// Every setting the settings window shows, grouped into sections and categories. New settings are
// added here; navigation and search pick them up without other changes.

import { CloudIcon, FolderIcon, PaletteIcon } from '../../components';
import { SYNC_SETTINGS_CATEGORY_ID } from '../sync';
import { AutosaveSetting } from './AutosaveSetting';
import { DefaultThemeSetting } from './DefaultThemeSetting';
import { SyncAccountSetting } from './SyncAccountSetting';
import { SyncFrequencySetting } from './SyncFrequencySetting';
import { SyncNowSetting } from './SyncNowSetting';
import { SyncVaultsSetting } from './SyncVaultsSetting';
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
      {
        id: SYNC_SETTINGS_CATEGORY_ID,
        label: 'Sync',
        Icon: CloudIcon,
        settings: [
          {
            id: 'sync-account',
            name: 'Google account',
            description: 'Sync your vaults through a GrapherMD folder in your Google Drive. GrapherMD can only see the files it puts there.',
            keywords: ['google', 'drive', 'sign in', 'login', 'sign out', 'cloud', 'backup'],
            Control: SyncAccountSetting,
          },
          {
            id: 'sync-vaults',
            name: 'Vaults to sync',
            description: 'New vaults are included automatically. A vault you deselect stops syncing on this device; its copy stays in Google Drive.',
            keywords: ['select', 'choose', 'upload', 'download', 'cloud'],
            Control: SyncVaultsSetting,
          },
          {
            id: 'sync-frequency',
            name: 'Auto-sync',
            description: 'How often to sync. Auto-sync also runs when the app opens and before it closes. With Manual only, syncing happens only when you choose Sync now.',
            keywords: ['automatic', 'interval', 'hour', 'day', 'manual', 'schedule', 'frequency'],
            Control: SyncFrequencySetting,
          },
          {
            id: 'sync-now',
            name: 'Sync now',
            description: 'Sync the selected vaults with Google Drive right away.',
            keywords: ['manual', 'status', 'last synced', 'upload', 'download'],
            Control: SyncNowSetting,
          },
        ],
      },
    ],
  },
];

export const FIRST_CATEGORY_ID = SETTINGS_SECTIONS[0]?.categories[0]?.id ?? '';

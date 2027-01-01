// Every setting the settings window shows, grouped into sections and categories. New settings are
// added here; navigation and search pick them up without other changes.

import { CloudIcon, FolderIcon, InfoIcon, PaletteIcon } from '../../components';
import { SYNC_SETTINGS_CATEGORY_ID } from '../sync';
import {
  AppVersionSetting,
  LicenseSetting,
  PrivacyPolicySetting,
  ReportProblemSetting,
  SourceCodeSetting,
  ThirdPartyNoticesSetting,
  WebsiteSetting,
} from './AboutSettings';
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
            description: 'How often to sync. Auto-sync also runs when the app opens and before it closes. With Manual only, syncing happens when you choose Sync now, save with Ctrl+S, rename, move, or delete a page, switch vaults, or add or remove an attachment.',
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
  {
    label: 'GrapherMD',
    categories: [
      {
        id: 'about',
        label: 'About',
        Icon: InfoIcon,
        settings: [
          {
            id: 'app-version',
            name: 'Version',
            description: 'The version of GrapherMD you are running.',
            keywords: ['about', 'update', 'release', 'changelog', 'what is new'],
            Control: AppVersionSetting,
          },
          {
            id: 'website',
            name: 'Website',
            description: 'Downloads, install help and the privacy policy for GrapherMD.',
            keywords: ['home page', 'download', 'install', 'site', 'web'],
            Control: WebsiteSetting,
          },
          {
            id: 'free-project',
            name: 'Free and open source',
            description: 'GrapherMD is a personal hobby project, shared for free. It has no ads, paid features or subscriptions, and its author makes no money from it. It comes with no warranty or support guarantee, so keep your own backups of notes that matter.',
            keywords: ['free', 'cost', 'price', 'money', 'warranty', 'disclaimer', 'hobby', 'source code', 'github'],
            Control: SourceCodeSetting,
          },
          {
            id: 'license',
            name: 'License',
            description: 'Released under the MIT License: you may use, copy, change and share GrapherMD freely, as long as the copyright notice and license text stay with it. It is provided "as is", without warranty of any kind.',
            keywords: ['mit', 'legal', 'copyright', 'terms'],
            Control: LicenseSetting,
          },
          {
            id: 'privacy',
            name: 'Privacy',
            description: 'Notes stay on this device unless you turn on sync, which stores them only in your own Google Drive. GrapherMD has no servers or accounts of its own, and no ads, analytics or tracking.',
            keywords: ['data', 'policy', 'tracking', 'analytics', 'google', 'personal information'],
            Control: PrivacyPolicySetting,
          },
          {
            id: 'third-party-notices',
            name: 'Open-source software',
            description: 'GrapherMD is built on open-source software such as Electron, React, TipTap and KaTeX. Their licenses and copyright notices are listed here and in the app folder.',
            keywords: ['licenses', 'credits', 'acknowledgements', 'attribution', 'fonts', 'notices'],
            Control: ThirdPartyNoticesSetting,
          },
          {
            id: 'trademarks',
            name: 'Trademarks',
            description: 'Google and Google Drive are trademarks of Google LLC. GrapherMD is an independent project and is not made by, affiliated with, or endorsed by Google. Other product names belong to their owners.',
            keywords: ['legal', 'google', 'affiliation', 'brand'],
          },
          {
            id: 'report-problem',
            name: 'Report a problem',
            description: 'Found a bug or have an idea? Open an issue on GitHub.',
            keywords: ['bug', 'feedback', 'help', 'support', 'issue', 'feature request'],
            Control: ReportProblemSetting,
          },
        ],
      },
    ],
  },
];

export const FIRST_CATEGORY_ID = SETTINGS_SECTIONS[0]?.categories[0]?.id ?? '';

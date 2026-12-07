// Reads and writes app-config.json in Electron's userData folder (vaults location, active vault).
// Validates incoming config from the renderer and updates the path allow-list to match.

import { app } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createEmptyAppConfig, parseAppConfig, type AppConfig } from '../../src/core/appConfig';
import { isMissingFileError, writeFileAtomic } from './atomicWrite';
import { isAllowedRootPath, setVaultsRootPath } from './pathAccess';

function appConfigPath(): string {
  return path.join(app.getPath('userData'), 'app-config.json');
}

export async function loadAppConfig(): Promise<AppConfig> {
  let appConfig: AppConfig;
  try {
    const configText = await fs.readFile(appConfigPath(), 'utf-8');
    appConfig = parseAppConfig(JSON.parse(configText));
  } catch (error) {
    if (!isMissingFileError(error)) console.warn('Could not read app config, starting fresh.', error);
    appConfig = createEmptyAppConfig();
  }

  if (appConfig.vaultsRootPath) setVaultsRootPath(appConfig.vaultsRootPath);
  return appConfig;
}

export async function saveAppConfig(rawConfig: unknown): Promise<void> {
  const appConfig = parseAppConfig(rawConfig);
  const { vaultsRootPath } = appConfig;
  if (vaultsRootPath && !isAllowedRootPath(vaultsRootPath)) {
    throw new Error(`The vaults location ${vaultsRootPath} was not chosen through the folder picker.`);
  }
  await writeFileAtomic(appConfigPath(), JSON.stringify(appConfig, null, 2));
  if (vaultsRootPath) setVaultsRootPath(vaultsRootPath);
}

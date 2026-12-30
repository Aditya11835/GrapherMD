// Syncs a vault's page titles (.vault/pages.json): merges this device's titles with Drive's against
// the titles after the last sync, then writes the merged titles to whichever side lacks them.

import { readJsonFile, writeJsonFile } from '../adapters/jsonFiles';
import { pageTitlesPath, parsePageTitles, serializePageTitles, type PageTitles } from '../core/pageTitles';
import { VAULT_METADATA_DIR } from '../core/vaultMetadata';
import { downloadFile, uploadFile } from './driveClient';
import { arePageTitlesEqual, mergePageTitles } from './titleMerge';
import { ensureRemoteFolder, type VaultRun } from './vaultRun';

const TITLES_FILE_NAME = 'pages.json';
export const REMOTE_TITLES_PATH = `${VAULT_METADATA_DIR}/${TITLES_FILE_NAME}`;

async function readRemoteTitles(run: VaultRun): Promise<PageTitles> {
  const remoteFile = run.tree.files.get(REMOTE_TITLES_PATH);
  if (!remoteFile) return {};
  try {
    const bytes = await downloadFile(run.context.cloud, remoteFile.id);
    return parsePageTitles(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return {};
  }
}

// Same text as writeJsonFile produces, so both copies of pages.json read alike.
const titlesFileBytes = (titles: PageTitles) => new TextEncoder().encode(`${JSON.stringify(serializePageTitles(titles), null, 2)}\n`);

export async function syncPageTitles(run: VaultRun): Promise<void> {
  const { context, vault, manifest } = run;
  const localTitles = parsePageTitles(await readJsonFile(context.fileSystem, pageTitlesPath(vault.rootPath)));
  const remoteTitles = await readRemoteTitles(run);
  const mergedTitles = mergePageTitles(manifest.titles, localTitles, remoteTitles);

  if (!arePageTitlesEqual(mergedTitles, localTitles)) {
    await writeJsonFile(context.fileSystem, pageTitlesPath(vault.rootPath), serializePageTitles(mergedTitles));
  }
  const remoteFile = run.tree.files.get(REMOTE_TITLES_PATH);
  if (!remoteFile || !arePageTitlesEqual(mergedTitles, remoteTitles)) {
    const target = remoteFile
      ? ({ kind: 'existing', fileId: remoteFile.id } as const)
      : ({ kind: 'new', name: TITLES_FILE_NAME, parentId: await ensureRemoteFolder(run, VAULT_METADATA_DIR) } as const);
    await uploadFile(context.cloud, target, titlesFileBytes(mergedTitles), context.deviceName);
  }
  manifest.titles = mergedTitles;
}

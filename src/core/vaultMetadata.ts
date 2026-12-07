// Models and parsers for the files in a vault's .vault folder: vault.json (identity) and
// links-index.json (outgoing links per page, version 2).

import { isNonEmptyString, isRecord, readStringArray } from './guards';
import { joinPath } from './paths';

export const VAULT_METADATA_DIR = '.vault';
const VAULT_CONFIG_FILE = 'vault.json';
const LINKS_INDEX_FILE = 'links-index.json';

export interface VaultConfig {
  version: 1;
  id: string;
  name: string;
  createdAt: string;
}

// Outgoing links per page, so backlinks and link updates do not need to read every file again.
// Targets are relative to the vaults location (so links between vaults survive a relocation);
// targets outside it are kept as absolute paths. Entries are reused while modifiedAt matches.
export interface PageLinkEntry {
  modifiedAt: number;
  outgoing: string[];
}

export interface LinksIndex {
  version: 2;
  pages: Record<string, PageLinkEntry>;
}

export function vaultConfigPath(vaultRootPath: string): string {
  return joinPath(vaultRootPath, VAULT_METADATA_DIR, VAULT_CONFIG_FILE);
}

export function linksIndexPath(vaultRootPath: string): string {
  return joinPath(vaultRootPath, VAULT_METADATA_DIR, LINKS_INDEX_FILE);
}

export function createVaultConfig(id: string, name: string, createdAt: Date): VaultConfig {
  return { version: 1, id, name, createdAt: createdAt.toISOString() };
}

// Vault folders copied in by hand may lack an id; callers assign one and rewrite the file.
export function parseVaultConfig(value: unknown): (Omit<VaultConfig, 'id'> & { id: string | null }) | null {
  if (!isRecord(value) || !isNonEmptyString(value.name)) return null;
  return {
    version: 1,
    id: isNonEmptyString(value.id) ? value.id : null,
    name: value.name,
    createdAt: isNonEmptyString(value.createdAt) ? value.createdAt : new Date(0).toISOString(),
  };
}

export function createEmptyLinksIndex(): LinksIndex {
  return { version: 2, pages: {} };
}

function parsePageLinkEntry(value: unknown): PageLinkEntry | null {
  if (!isRecord(value) || typeof value.modifiedAt !== 'number') return null;
  return { modifiedAt: value.modifiedAt, outgoing: readStringArray(value.outgoing) };
}

// An index from an older version is dropped: it is rebuilt from the pages on the next scan.
export function parseLinksIndex(value: unknown): LinksIndex {
  if (!isRecord(value) || value.version !== 2 || !isRecord(value.pages)) return createEmptyLinksIndex();
  const linksIndex = createEmptyLinksIndex();
  for (const [relativePath, rawEntry] of Object.entries(value.pages)) {
    const pageEntry = parsePageLinkEntry(rawEntry);
    if (pageEntry) linksIndex.pages[relativePath] = pageEntry;
  }
  return linksIndex;
}

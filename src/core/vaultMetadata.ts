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

export interface PageLinkEntry {
  title: string;
  outgoing: string[];
}

export interface LinksIndex {
  version: 1;
  pages: Record<string, PageLinkEntry>;
  backlinks: Record<string, string[]>;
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
  return { version: 1, pages: {}, backlinks: {} };
}

function parsePageLinkEntry(value: unknown): PageLinkEntry | null {
  if (!isRecord(value) || typeof value.title !== 'string') return null;
  return { title: value.title, outgoing: readStringArray(value.outgoing) };
}

export function parseLinksIndex(value: unknown): LinksIndex {
  if (!isRecord(value) || !isRecord(value.pages)) return createEmptyLinksIndex();

  const linksIndex = createEmptyLinksIndex();
  for (const [relativePath, rawEntry] of Object.entries(value.pages)) {
    const pageEntry = parsePageLinkEntry(rawEntry);
    if (pageEntry) linksIndex.pages[relativePath] = pageEntry;
  }

  const rawBacklinks = isRecord(value.backlinks) ? value.backlinks : {};
  for (const [targetKey, sourcePaths] of Object.entries(rawBacklinks)) {
    linksIndex.backlinks[targetKey] = readStringArray(sourcePaths);
  }
  return linksIndex;
}

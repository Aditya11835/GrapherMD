// Builds the link picker's option list from the vaults and pages: a browsable tree when the field is
// empty, otherwise web address, matching pages with their location, and a create option.

import type { VaultRegistryEntry } from '../../core/appConfig';
import { toWebHref } from '../../core/linkPaths';
import { buildPageTree, flattenVisibleTree, type PageTreeNode } from '../../core/pageTree';
import { getDirName } from '../../core/paths';
import type { VaultPage } from '../vault';

export type PickerOption =
  | { kind: 'web'; key: string; href: string }
  | { kind: 'vault'; key: string; vault: VaultRegistryEntry; isExpanded: boolean }
  | { kind: 'page'; key: string; page: VaultPage; context: string; depth: number; expandKey: string | null; isExpanded: boolean }
  | { kind: 'folder'; key: string; title: string; depth: number; isExpanded: boolean }
  | { kind: 'create'; key: string; title: string; vaultName: string }
  | { kind: 'remove'; key: string };

export interface PickerSource {
  vaults: VaultRegistryEntry[];
  pagesByVaultId: Readonly<Record<string, VaultPage[]>>;
  // Vault of the page being edited: new pages are created there.
  homeVault: VaultRegistryEntry | null;
}

const MAX_SEARCH_RESULTS = 40;
const titleCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function vaultExpandKey(vaultId: string): string {
  return `vault:${vaultId}`;
}

// "|" cannot appear in file names, so it cleanly separates the vault from the node path.
function nodeExpandKey(vaultId: string, nodeId: string): string {
  return `${vaultExpandKey(vaultId)}|${nodeId}`;
}

function nodeOption(vault: VaultRegistryEntry, node: PageTreeNode<VaultPage>, depth: number, isExpanded: boolean): PickerOption {
  const expandKey = node.children.length > 0 ? nodeExpandKey(vault.id, node.id) : null;
  if (!node.page) return { kind: 'folder', key: nodeExpandKey(vault.id, node.id), title: node.title, depth, isExpanded };
  return { kind: 'page', key: `page:${node.page.path}`, page: node.page, context: '', depth, expandKey, isExpanded };
}

function browseOptions(source: PickerSource, expandedKeys: ReadonlySet<string>): PickerOption[] {
  return source.vaults.flatMap((vault) => {
    const vaultKey = vaultExpandKey(vault.id);
    const vaultRow: PickerOption = { kind: 'vault', key: vaultKey, vault, isExpanded: expandedKeys.has(vaultKey) };
    if (!expandedKeys.has(vaultKey)) return [vaultRow];
    const prefix = `${vaultKey}|`;
    const expandedNodeIds = new Set([...expandedKeys].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length)));
    const tree = buildPageTree(source.pagesByVaultId[vault.id] ?? []);
    const rows = flattenVisibleTree(tree, expandedNodeIds).map(({ node, depth, isExpanded }) => nodeOption(vault, node, depth + 1, isExpanded));
    return [vaultRow, ...rows];
  });
}

// "Vault / Parent / Child", so pages with the same title can be told apart in results.
function pageContext(vault: VaultRegistryEntry, pages: VaultPage[], relativePath: string): string {
  const parentTitles: string[] = [];
  for (let folder = getDirName(relativePath); folder; folder = getDirName(folder)) {
    const parentPage = pages.find((page) => page.relativePath === `${folder}.md`);
    parentTitles.unshift(parentPage?.title ?? folder.split('/').pop() ?? folder);
  }
  return [vault.name, ...parentTitles].join(' / ');
}

function searchOptions(source: PickerSource, query: string): PickerOption[] {
  const needle = query.toLocaleLowerCase();
  const matches = source.vaults.flatMap((vault) => {
    const pages = source.pagesByVaultId[vault.id] ?? [];
    return pages
      .map((page) => ({ vault, pages, page, matchIndex: page.title.toLocaleLowerCase().indexOf(needle) }))
      .filter((match) => match.matchIndex >= 0);
  });
  matches.sort((first, second) => Number(first.matchIndex > 0) - Number(second.matchIndex > 0) || titleCollator.compare(first.page.title, second.page.title));
  return matches.slice(0, MAX_SEARCH_RESULTS).map(({ vault, pages, page }) => ({
    kind: 'page',
    key: `page:${page.path}`,
    page,
    context: pageContext(vault, pages, page.relativePath),
    depth: 0,
    expandKey: null,
    isExpanded: false,
  }));
}

function createOption(source: PickerSource, query: string): PickerOption[] {
  const { homeVault } = source;
  if (!homeVault) return [];
  const hasSameTitle = (source.pagesByVaultId[homeVault.id] ?? []).some((page) => getDirName(page.relativePath) === '' && page.title === query);
  return hasSameTitle ? [] : [{ kind: 'create', key: 'create', title: query, vaultName: homeVault.name }];
}

export function buildPickerOptions(source: PickerSource, query: string, expandedKeys: ReadonlySet<string>, canRemove: boolean): PickerOption[] {
  const trimmedQuery = query.trim();
  const removeOption: PickerOption[] = canRemove ? [{ kind: 'remove', key: 'remove' }] : [];
  if (!trimmedQuery) return [...browseOptions(source, expandedKeys), ...removeOption];
  const webHref = toWebHref(trimmedQuery);
  if (webHref) return [{ kind: 'web', key: 'web', href: webHref }, ...searchOptions(source, trimmedQuery), ...removeOption];
  return [...searchOptions(source, trimmedQuery), ...createOption(source, trimmedQuery), ...removeOption];
}

export function expandKeyOf(option: PickerOption): string | null {
  if (option.kind === 'vault' || option.kind === 'folder') return option.key;
  return option.kind === 'page' ? option.expandKey : null;
}

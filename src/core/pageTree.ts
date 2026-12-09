// Builds the sidebar's page tree from a flat page list (pages, sub-page folders, or both), sorted
// by name or by last edit, and flattens it into visible rows for the expanded nodes. Marks
// siblings that share a title.

import { getBaseName, getDirName, stripMarkdownExtension } from './paths';

export interface TreePageSource {
  relativePath: string;
  title: string;
  modifiedAt: number;
}

export type PageSortOrder = 'title-ascending' | 'title-descending' | 'edited-newest' | 'edited-oldest';

export const PAGE_SORT_ORDERS: readonly PageSortOrder[] = ['title-ascending', 'title-descending', 'edited-newest', 'edited-oldest'];

// A node is a page, a folder of sub-pages, or both ("Parent.md" plus "Parent/").
export interface PageTreeNode<Page extends TreePageSource> {
  id: string;
  title: string;
  folderRelativePath: string;
  page: Page | null;
  children: PageTreeNode<Page>[];
  hasSiblingWithSameTitle: boolean;
  // The newest edit of this page or any page below it, so a folder sorts by its latest activity.
  latestModifiedAt: number;
}

export interface VisibleTreeRow<Page extends TreePageSource> {
  node: PageTreeNode<Page>;
  depth: number;
  isExpanded: boolean;
}

const titleCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

// The id is the exact vault-relative path without ".md": unique on disk even when titles repeat,
// and case-exact so "Notes" and "notes" on a case-sensitive disk stay two separate nodes.
export function pageNodeId(relativePathWithoutExtension: string): string {
  return relativePathWithoutExtension;
}

export function pageNodeIdOf(relativePath: string): string {
  return pageNodeId(stripMarkdownExtension(relativePath));
}

type NodeComparer = <Page extends TreePageSource>(first: PageTreeNode<Page>, second: PageTreeNode<Page>) => number;

const compareByTitle: NodeComparer = (first, second) =>
  titleCollator.compare(first.title, second.title) || titleCollator.compare(first.id, second.id);

const NODE_COMPARERS: Record<PageSortOrder, NodeComparer> = {
  'title-ascending': compareByTitle,
  'title-descending': (first, second) => compareByTitle(second, first),
  'edited-newest': (first, second) => second.latestModifiedAt - first.latestModifiedAt || compareByTitle(first, second),
  'edited-oldest': (first, second) => first.latestModifiedAt - second.latestModifiedAt || compareByTitle(first, second),
};

function markRepeatedTitles<Page extends TreePageSource>(siblings: PageTreeNode<Page>[]): void {
  const titleCounts = new Map<string, number>();
  for (const node of siblings) titleCounts.set(node.title, (titleCounts.get(node.title) ?? 0) + 1);
  for (const node of siblings) node.hasSiblingWithSameTitle = (titleCounts.get(node.title) ?? 0) > 1;
}

// Children are finished first, so each node's latest edit is known before its siblings are sorted.
function finishTree<Page extends TreePageSource>(nodes: PageTreeNode<Page>[], compareNodes: NodeComparer): PageTreeNode<Page>[] {
  for (const node of nodes) {
    finishTree(node.children, compareNodes);
    const childModifiedTimes = node.children.map((child) => child.latestModifiedAt);
    node.latestModifiedAt = Math.max(node.page?.modifiedAt ?? 0, ...childModifiedTimes);
  }
  nodes.sort(compareNodes);
  markRepeatedTitles(nodes);
  return nodes;
}

export function buildPageTree<Page extends TreePageSource>(pages: Page[], sortOrder: PageSortOrder = 'title-ascending'): PageTreeNode<Page>[] {
  const rootNodes: PageTreeNode<Page>[] = [];
  const nodesById = new Map<string, PageTreeNode<Page>>();

  const ensureNode = (folderRelativePath: string): PageTreeNode<Page> => {
    const id = pageNodeId(folderRelativePath);
    const existingNode = nodesById.get(id);
    if (existingNode) return existingNode;

    const title = getBaseName(folderRelativePath);
    const node: PageTreeNode<Page> = { id, title, folderRelativePath, page: null, children: [], hasSiblingWithSameTitle: false, latestModifiedAt: 0 };
    nodesById.set(id, node);
    const parentFolder = getDirName(folderRelativePath);
    const siblings = parentFolder ? ensureNode(parentFolder).children : rootNodes;
    siblings.push(node);
    return node;
  };

  for (const page of pages) {
    const node = ensureNode(stripMarkdownExtension(page.relativePath));
    node.page = page;
    node.title = page.title;
  }
  return finishTree(rootNodes, NODE_COMPARERS[sortOrder]);
}

export function flattenVisibleTree<Page extends TreePageSource>(
  nodes: PageTreeNode<Page>[],
  expandedIds: ReadonlySet<string>,
  depth = 0,
): VisibleTreeRow<Page>[] {
  return nodes.flatMap((node) => {
    const isExpanded = expandedIds.has(node.id);
    const row: VisibleTreeRow<Page> = { node, depth, isExpanded };
    if (!isExpanded || node.children.length === 0) return [row];
    return [row, ...flattenVisibleTree(node.children, expandedIds, depth + 1)];
  });
}

export function ancestorNodeIds(relativePath: string): string[] {
  const ancestorIds: string[] = [];
  for (let folder = getDirName(relativePath); folder; folder = getDirName(folder)) {
    ancestorIds.push(pageNodeId(folder));
  }
  return ancestorIds;
}

// Every node that has sub-pages: the folders above each page.
export function parentNodeIds(relativePaths: string[]): string[] {
  return [...new Set(relativePaths.flatMap(ancestorNodeIds))];
}

// Names already used in a folder, as page files ("Name.md") or sub-page folders ("Name/").
export function namesUsedInFolder(relativePaths: string[], folderRelativePath: string): string[] {
  const prefix = folderRelativePath ? `${folderRelativePath}/` : '';
  const usedNames: string[] = [];
  for (const relativePath of relativePaths) {
    if (!relativePath.startsWith(prefix)) continue;
    const [firstSegment = ''] = relativePath.slice(prefix.length).split('/');
    usedNames.push(stripMarkdownExtension(firstSegment));
  }
  return usedNames;
}

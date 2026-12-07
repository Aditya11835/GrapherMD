// Builds the sidebar's page tree from a flat page list (pages, sub-page folders, or both) and
// flattens it into visible rows for the expanded nodes. Marks siblings that share a title.

import { getBaseName, getDirName, stripMarkdownExtension } from './paths';

export interface TreePageSource {
  relativePath: string;
  title: string;
}

// A node is a page, a folder of sub-pages, or both ("Parent.md" plus "Parent/").
export interface PageTreeNode<Page extends TreePageSource> {
  id: string;
  title: string;
  folderRelativePath: string;
  page: Page | null;
  children: PageTreeNode<Page>[];
  hasSiblingWithSameTitle: boolean;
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

function compareNodes<Page extends TreePageSource>(first: PageTreeNode<Page>, second: PageTreeNode<Page>): number {
  return titleCollator.compare(first.title, second.title) || titleCollator.compare(first.id, second.id);
}

function markRepeatedTitles<Page extends TreePageSource>(siblings: PageTreeNode<Page>[]): void {
  const titleCounts = new Map<string, number>();
  for (const node of siblings) titleCounts.set(node.title, (titleCounts.get(node.title) ?? 0) + 1);
  for (const node of siblings) node.hasSiblingWithSameTitle = (titleCounts.get(node.title) ?? 0) > 1;
}

function finishTree<Page extends TreePageSource>(nodes: PageTreeNode<Page>[]): PageTreeNode<Page>[] {
  nodes.sort(compareNodes);
  markRepeatedTitles(nodes);
  for (const node of nodes) finishTree(node.children);
  return nodes;
}

export function buildPageTree<Page extends TreePageSource>(pages: Page[]): PageTreeNode<Page>[] {
  const rootNodes: PageTreeNode<Page>[] = [];
  const nodesById = new Map<string, PageTreeNode<Page>>();

  const ensureNode = (folderRelativePath: string): PageTreeNode<Page> => {
    const id = pageNodeId(folderRelativePath);
    const existingNode = nodesById.get(id);
    if (existingNode) return existingNode;

    const title = getBaseName(folderRelativePath);
    const node: PageTreeNode<Page> = { id, title, folderRelativePath, page: null, children: [], hasSiblingWithSameTitle: false };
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
  return finishTree(rootNodes);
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

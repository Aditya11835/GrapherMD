import { getBaseName, getDirName, stripMarkdownExtension } from './paths';

export interface TreePageSource {
  relativePath: string;
  name: string;
}

// A node is a page, a folder of sub-pages, or both ("Parent.md" plus "Parent/").
export interface PageTreeNode<Page extends TreePageSource> {
  id: string;
  title: string;
  folderRelativePath: string;
  page: Page | null;
  children: PageTreeNode<Page>[];
}

export interface VisibleTreeRow<Page extends TreePageSource> {
  node: PageTreeNode<Page>;
  depth: number;
  isExpanded: boolean;
}

const titleCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function pageNodeId(relativePathWithoutExtension: string): string {
  return relativePathWithoutExtension.toLowerCase();
}

function sortTree<Page extends TreePageSource>(nodes: PageTreeNode<Page>[]): PageTreeNode<Page>[] {
  nodes.sort((first, second) => titleCollator.compare(first.title, second.title));
  for (const node of nodes) sortTree(node.children);
  return nodes;
}

export function buildPageTree<Page extends TreePageSource>(pages: Page[]): PageTreeNode<Page>[] {
  const rootNodes: PageTreeNode<Page>[] = [];
  const nodesById = new Map<string, PageTreeNode<Page>>();

  const ensureNode = (folderRelativePath: string): PageTreeNode<Page> => {
    const id = pageNodeId(folderRelativePath);
    const existingNode = nodesById.get(id);
    if (existingNode) return existingNode;

    const node: PageTreeNode<Page> = { id, title: getBaseName(folderRelativePath), folderRelativePath, page: null, children: [] };
    nodesById.set(id, node);
    const parentFolder = getDirName(folderRelativePath);
    const siblings = parentFolder ? ensureNode(parentFolder).children : rootNodes;
    siblings.push(node);
    return node;
  };

  for (const page of pages) {
    const node = ensureNode(stripMarkdownExtension(page.relativePath));
    node.page = page;
    node.title = page.name;
  }
  return sortTree(rootNodes);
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

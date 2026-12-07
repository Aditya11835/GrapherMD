import { useCallback, useEffect, useMemo } from 'react';
import { ancestorNodeIds, buildPageTree, flattenVisibleTree, pageNodeIdOf } from '../../core/pageTree';
import { isWithinFolder } from '../../core/paths';
import { movePageNodeToBin } from '../bin';
import { useActiveFilePath } from '../document';
import { notify, notifyError } from '../notifications';
import { runGuarded } from '../unsaved-guard';
import { renamePage, useActiveVault, useVaultPages } from '../vault';
import {
  expandNodes,
  loadPageTreeForVault,
  setRenamingNode,
  toggleNodeExpanded,
  useExpandedIds,
  useRenamingNodeId,
} from './pageTreeStore';
import { PageTreeRow } from './PageTreeRow';
import type { CreatePageHandler, PageNode, SidebarProps } from './types';

function containsPage(node: PageNode, relativePath: string | null): boolean {
  if (!relativePath) return false;
  return node.page?.relativePath === relativePath || isWithinFolder(relativePath, node.folderRelativePath);
}

interface PageTreeProps {
  onOpenPage: SidebarProps['onOpenPage'];
  onCreatePage: CreatePageHandler;
}

export function PageTree({ onOpenPage, onCreatePage }: PageTreeProps) {
  const activeVaultId = useActiveVault()?.id ?? null;
  const pages = useVaultPages();
  const activeFilePath = useActiveFilePath();
  const expandedIds = useExpandedIds();
  const renamingNodeId = useRenamingNodeId();

  useEffect(() => loadPageTreeForVault(activeVaultId), [activeVaultId]);

  const tree = useMemo(() => buildPageTree(pages), [pages]);
  const visibleRows = useMemo(() => flattenVisibleTree(tree, expandedIds), [tree, expandedIds]);
  const activeRelativePath = useMemo(
    () => pages.find((page) => page.path === activeFilePath)?.relativePath ?? null,
    [pages, activeFilePath],
  );

  useEffect(() => {
    if (activeRelativePath) expandNodes(ancestorNodeIds(activeRelativePath));
  }, [activeRelativePath]);

  const openNode = useCallback((node: PageNode) => node.page && onOpenPage(node.page), [onOpenPage]);
  const toggleNode = useCallback((node: PageNode) => toggleNodeExpanded(node.id), []);
  const startRename = useCallback((node: PageNode) => setRenamingNode(node.id), []);
  const cancelRename = useCallback(() => setRenamingNode(null), []);

  const commitRename = useCallback(async (node: PageNode, newTitle: string) => {
    setRenamingNode(null);
    if (!node.page) return;
    try {
      await renamePage(node.page, newTitle);
    } catch (error) {
      notifyError(error, `Could not rename "${node.title}".`);
    }
  }, []);

  const addSubPage = useCallback(async (node: PageNode) => {
    const createdPage = await onCreatePage(node.folderRelativePath);
    if (!createdPage) return;
    expandNodes([node.id]);
    setRenamingNode(pageNodeIdOf(createdPage.relativePath));
  }, [onCreatePage]);

  const moveToBin = useCallback(async (node: PageNode) => {
    const moveNode = async () => {
      try {
        await movePageNodeToBin(node);
        notify(`Moved "${node.title}" to the Bin.`);
      } catch (error) {
        notifyError(error, `Could not move "${node.title}" to the Bin.`);
      }
    };
    // Binning the open page (or a parent of it) closes it, so unsaved edits are offered a save first.
    if (containsPage(node, activeRelativePath)) await runGuarded(moveNode);
    else await moveNode();
  }, [activeRelativePath]);

  return (
    <ul className="page-list">
      {visibleRows.map(({ node, depth, isExpanded }) => (
        <PageTreeRow
          key={node.id}
          node={node}
          depth={depth}
          isExpanded={isExpanded}
          isActive={node.page !== null && node.page.path === activeFilePath}
          isRenaming={node.id === renamingNodeId}
          onOpen={openNode}
          onToggle={toggleNode}
          onStartRename={startRename}
          onCommitRename={commitRename}
          onCancelRename={cancelRename}
          onAddSubPage={addSubPage}
          onDelete={moveToBin}
        />
      ))}
    </ul>
  );
}

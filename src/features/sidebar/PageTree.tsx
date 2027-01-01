// The sidebar's page tree for the active vault: opening, expanding, renaming, adding sub-pages,
// dragging pages under other pages, and moving pages to the Bin (asking about unsaved edits in tabs
// that would close). The empty space below the rows takes drops to the top of the vault.

import { useCallback, useEffect, useMemo, type DragEvent } from 'react';
import { ancestorNodeIds, buildPageTree, flattenVisibleTree, pageNodeIdOf } from '../../core/pageTree';
import { isSamePath } from '../../core/paths';
import { movePageNodeToBin, tabIdsInPageNode } from '../bin';
import { useActiveFilePath } from '../document';
import { notify, notifyError } from '../notifications';
import { confirmCloseTabs } from '../unsaved-guard';
import { renamePage, useActiveVault, useVaultPages } from '../vault';
import {
  expandNodes,
  loadPageTreeForVault,
  setRenamingNode,
  toggleNodeExpanded,
  useExpandedIds,
  usePageSortOrder,
  useRenamingNodeId,
} from './pageTreeStore';
import { PageTreeRow } from './PageTreeRow';
import { usePageDrag, VAULT_TOP_DROP_ID } from './usePageDrag';
import type { CreatePageHandler, PageNode, SidebarProps } from './types';

interface PageTreeProps {
  onOpenPage: SidebarProps['onOpenPage'];
  onCreatePage: CreatePageHandler;
}

export function PageTree({ onOpenPage, onCreatePage }: PageTreeProps) {
  const activeVault = useActiveVault();
  const activeVaultId = activeVault?.id ?? null;
  const pages = useVaultPages();
  const activeFilePath = useActiveFilePath();
  const expandedIds = useExpandedIds();
  const renamingNodeId = useRenamingNodeId();
  const sortOrder = usePageSortOrder();
  const pageDrag = usePageDrag();

  useEffect(() => loadPageTreeForVault(activeVaultId), [activeVaultId]);

  const tree = useMemo(() => buildPageTree(pages, sortOrder), [pages, sortOrder]);
  const visibleRows = useMemo(() => flattenVisibleTree(tree, expandedIds), [tree, expandedIds]);
  const activeRelativePath = useMemo(
    () => (activeFilePath ? (pages.find((page) => isSamePath(page.path, activeFilePath))?.relativePath ?? null) : null),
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

  const vaultRootPath = activeVault?.rootPath ?? null;
  const moveToBin = useCallback(async (node: PageNode) => {
    // Binning closes the node's open tabs, so their unsaved edits are offered a save first.
    if (!vaultRootPath || !(await confirmCloseTabs(tabIdsInPageNode(vaultRootPath, node)))) return;
    try {
      await movePageNodeToBin(node);
      notify(`Moved "${node.title}" to the Bin.`);
    } catch (error) {
      notifyError(error, `Could not move "${node.title}" to the Bin.`);
    }
  }, [vaultRootPath]);

  const { drop } = pageDrag;
  const dropOnRow = useCallback((node: PageNode, event: DragEvent) => void drop(node, event), [drop]);

  return (
    <div
      className="page-tree"
      data-drop-target={pageDrag.dropTargetId === VAULT_TOP_DROP_ID || undefined}
      onDragOver={(event) => pageDrag.dragOver(null, true, event)}
      onDrop={(event) => void pageDrag.drop(null, event)}
    >
      <ul className="page-list">
        {visibleRows.map(({ node, depth, isExpanded }) => (
          <PageTreeRow
            key={node.id}
            node={node}
            depth={depth}
            isExpanded={isExpanded}
            isActive={node.page !== null && node.page.relativePath === activeRelativePath}
            isRenaming={node.id === renamingNodeId}
            isDropTarget={node.id === pageDrag.dropTargetId}
            onOpen={openNode}
            onToggle={toggleNode}
            onStartRename={startRename}
            onCommitRename={commitRename}
            onCancelRename={cancelRename}
            onAddSubPage={addSubPage}
            onDelete={moveToBin}
            onDragStart={pageDrag.startDrag}
            onDragOver={pageDrag.dragOver}
            onDrop={dropOnRow}
            onDragEnd={pageDrag.endDrag}
          />
        ))}
      </ul>
    </div>
  );
}

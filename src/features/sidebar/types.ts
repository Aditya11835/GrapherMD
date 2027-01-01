// Shared types for the sidebar: page tree nodes, row handlers (including dragging), and the sidebar's props.

import type { DragEvent } from 'react';
import type { PageTreeNode } from '../../core/pageTree';
import type { VaultPage } from '../vault';

export type PageNode = PageTreeNode<VaultPage>;

export interface PageTreeHandlers {
  onOpen: (node: PageNode) => void;
  onToggle: (node: PageNode) => void;
  onStartRename: (node: PageNode) => void;
  onCommitRename: (node: PageNode, newTitle: string) => void;
  onCancelRename: () => void;
  onAddSubPage: (node: PageNode) => void;
  onDelete: (node: PageNode) => void;
  onDragStart: (node: PageNode, event: DragEvent) => void;
  onDragOver: (node: PageNode, isExpanded: boolean, event: DragEvent) => void;
  onDrop: (node: PageNode, event: DragEvent) => void;
  onDragEnd: () => void;
}

export type CreatePageHandler = (parentFolderRelativePath?: string) => Promise<VaultPage | null>;

export interface SidebarProps {
  onOpenPage: (page: VaultPage) => void;
  onCreatePage: CreatePageHandler;
  onSwitchVault: (vaultId: string) => void;
}

// Shared types for the sidebar: page tree nodes, row handlers, and the sidebar's props.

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
}

export type CreatePageHandler = (parentFolderRelativePath?: string) => Promise<VaultPage | null>;

export interface SidebarProps {
  onOpenPage: (page: VaultPage) => void;
  onCreatePage: CreatePageHandler;
  onSwitchVault: (vaultId: string) => void;
}

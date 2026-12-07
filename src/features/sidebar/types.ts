import type { VaultFileEntry } from '../../adapters';
import type { PageTreeNode } from '../../core/pageTree';

export type PageNode = PageTreeNode<VaultFileEntry>;

export interface PageTreeHandlers {
  onOpen: (node: PageNode) => void;
  onToggle: (node: PageNode) => void;
  onStartRename: (node: PageNode) => void;
  onCommitRename: (node: PageNode, newTitle: string) => void;
  onCancelRename: () => void;
  onAddSubPage: (node: PageNode) => void;
  onDelete: (node: PageNode) => void;
}

export type CreatePageHandler = (parentFolderRelativePath?: string) => Promise<VaultFileEntry | null>;

export interface SidebarProps {
  onOpenPage: (page: VaultFileEntry) => void;
  onCreatePage: CreatePageHandler;
  onSwitchVault: (vaultId: string) => void;
}

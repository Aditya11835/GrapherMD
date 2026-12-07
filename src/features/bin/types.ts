// Shared types for the Bin feature: the page-tree node shape it can bin, and recorded moves.

import type { VaultPage } from '../vault';

export interface BinnableNode {
  title: string;
  folderRelativePath: string;
  page: VaultPage | null;
}

export interface RecordedMove {
  fromPath: string;
  toPath: string;
}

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

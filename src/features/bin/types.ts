import type { VaultFileEntry } from '../../adapters';

export interface BinnableNode {
  title: string;
  folderRelativePath: string;
  page: VaultFileEntry | null;
}

export interface RecordedMove {
  fromPath: string;
  toPath: string;
}

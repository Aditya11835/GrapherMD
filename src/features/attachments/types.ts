// Types for attached images and files: where a page stores them, what the editor provides to the
// attachment nodes and commands, and the node names shared by the slice.

export const IMAGE_NODE = 'image';
export const INLINE_IMAGE_NODE = 'inlineImage';
export const FILE_ATTACHMENT_NODE = 'fileAttachment';

export interface AttachmentLocation {
  vaultRootPath: string;
  // Where new attachments of the page are copied to.
  folderPath: string;
}

export interface AttachmentEnvironment {
  getSourceFilePath: () => string;
  // Null outside a vault, where there is no folder to store files in.
  getAttachmentLocation: () => AttachmentLocation | null;
}

export interface AttachmentNodeOptions {
  getSourceFilePath: () => string;
}

export interface StoredAttachment {
  filePath: string;
  fileName: string;
}

export type ResolvedAttachment =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'found'; filePath: string | null; url: string; sizeBytes: number | null };

// Which node attributes hold a link target and its label, so moved pages can update them.
export interface AttachmentLinkAttributes {
  hrefAttribute: string;
  labelAttribute: string;
}

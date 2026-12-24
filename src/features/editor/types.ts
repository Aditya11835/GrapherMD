// Types shared by the editor and the features that serve it: link kinds and descriptions, link
// picker requests and results, and the EditorHost interface the app provides.

import type { ReactNode } from 'react';
import type { AttachmentLocation } from '../attachments';

export type LinkKind = 'web' | 'page' | 'subpage' | 'missing';

export interface LinkDescription {
  kind: LinkKind;
  // Where the link goes, in words: a web address, or the page's vault and parents.
  destination: string;
}

export type LinkTarget = { kind: 'web'; href: string } | { kind: 'page'; filePath: string; title: string };

export interface LinkPickerRequest {
  anchorRect: { top: number; bottom: number; left: number };
  currentHref: string | null;
  initialQuery: string;
  sourceFilePath: string;
}

export type LinkPickerResult = LinkTarget | 'remove' | null;

export interface EditorFileInfo {
  // Vault pages keep their title as the first "# " line of the file.
  isVaultPage: boolean;
  title: string;
}

// Cross-feature actions the editor needs; App provides them so the editor stays independent of vaults.
export interface EditorHost {
  describeFile: (filePath: string) => EditorFileInfo;
  renamePage: (filePath: string, title: string) => Promise<void>;
  describeLink: (href: string, sourceFilePath: string) => LinkDescription;
  openLink: (href: string, sourceFilePath: string, label: string) => void;
  pickLinkTarget: (request: LinkPickerRequest) => Promise<LinkPickerResult>;
  createSubPage: (parentFilePath: string) => Promise<{ filePath: string; title: string } | null>;
  subscribeToLinkTargets: (listener: () => void) => () => void;
  // Where images and files added to this file are stored; null outside a vault.
  attachmentLocationFor: (filePath: string) => AttachmentLocation | null;
  renderPageFooter: (tabId: string) => ReactNode;
}

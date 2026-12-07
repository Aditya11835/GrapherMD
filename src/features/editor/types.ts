import type { WikiLink } from '../../core/wikiLinks';

// Cross-feature actions the editor needs; App provides them so the editor stays independent of vaults.
export interface EditorHost {
  openPageLink: (target: string) => void;
  canCreateSubPage: () => boolean;
  createSubPage: () => Promise<WikiLink | null>;
}

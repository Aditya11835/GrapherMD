// Page links are stored as [[target|label]]. The target is the vault-relative path without ".md",
// which stays unique when several pages share a title; the label is the title shown in the editor.
export const WIKI_LINK_PATTERN = /^\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/;

export interface WikiLink {
  target: string;
  label: string;
}

export function parseWikiLink(source: string): (WikiLink & { raw: string }) | null {
  const match = WIKI_LINK_PATTERN.exec(source);
  if (!match) return null;
  const [raw, rawTarget = '', rawLabel] = match;
  const target = rawTarget.trim();
  if (!target) return null;
  return { raw, target, label: rawLabel?.trim() || target.split('/').pop() || target };
}

// "|" and "]" would end the link early, so they are replaced in labels.
export function formatWikiLink({ target, label }: WikiLink): string {
  const safeLabel = label.replace(/[|\]\n]/g, ' ').trim();
  return safeLabel && safeLabel !== target ? `[[${target}|${safeLabel}]]` : `[[${target}]]`;
}

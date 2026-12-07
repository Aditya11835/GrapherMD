// Works out the short location hint shown on tabs whose titles repeat (vault or parent folder).

import { getBaseName, getDirName } from '../../core/paths';
import type { DocumentTab } from '../document';
import { locatePage } from '../vault';

// Where a tab's page lives, shown only when another tab has the same title.
function locationHint(tab: DocumentTab, sameTitledTabs: DocumentTab[]): string {
  const located = locatePage(tab.filePath);
  if (!located) return 'outside vaults';
  const isInOneVault = sameTitledTabs.every((otherTab) => locatePage(otherTab.filePath)?.vault.id === located.vault.id);
  if (!isInOneVault) return located.vault.name;
  const parentFolder = getDirName(located.page.relativePath);
  return parentFolder ? getBaseName(parentFolder) : located.vault.name;
}

export function tabHintsFor(tabs: DocumentTab[]): Map<string, string> {
  const hints = new Map<string, string>();
  for (const tab of tabs) {
    const sameTitledTabs = tabs.filter((otherTab) => otherTab.title === tab.title);
    if (sameTitledTabs.length > 1) hints.set(tab.id, locationHint(tab, sameTitledTabs));
  }
  return hints;
}

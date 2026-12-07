// Footer rendered under each page; currently the backlinks panel for the tab's file.

import { useTab } from '../document';
import { BacklinksPanel } from '../page-links';
import { openVaultPage } from './pageActions';

export function PageFooter({ tabId }: { tabId: string }) {
  const tab = useTab(tabId);
  return tab ? <BacklinksPanel filePath={tab.filePath} onOpenPage={openVaultPage} /> : null;
}

// The sidebar's row of page actions as icon buttons with hints: New page, Sort pages, Expand all,
// and Collapse all.

import { CollapseAllIcon, ExpandAllIcon, HintButton, HintToolbar, NewPageIcon, shortcutLabel } from '../../components';
import { parentNodeIds } from '../../core/pageTree';
import { useActiveVault, useVaultPages } from '../vault';
import { collapseAllNodes, expandNodes, startRenamingPage } from './pageTreeStore';
import { SortMenuButton } from './SortMenu';
import type { CreatePageHandler } from './types';

export function SidebarActions({ onCreatePage }: { onCreatePage: CreatePageHandler }) {
  const activeVault = useActiveVault();
  const pages = useVaultPages();
  const hasPages = pages.length > 0;
  const hasSubPages = pages.some((page) => page.relativePath.includes('/'));

  const createTopLevelPage = async () => {
    const createdPage = await onCreatePage();
    if (createdPage) startRenamingPage(createdPage.relativePath);
  };

  return (
    <HintToolbar label="Page actions" className="sidebar__actions">
      <HintButton hint={`New page (${shortcutLabel('N')})`} disabled={!activeVault} onClick={() => void createTopLevelPage()}>
        <NewPageIcon />
      </HintButton>
      <SortMenuButton isDisabled={!hasPages} />
      <HintButton hint="Expand all" disabled={!hasSubPages} onClick={() => expandNodes(parentNodeIds(pages.map((page) => page.relativePath)))}>
        <ExpandAllIcon />
      </HintButton>
      <HintButton hint="Collapse all" disabled={!hasSubPages} onClick={collapseAllNodes}>
        <CollapseAllIcon />
      </HintButton>
    </HintToolbar>
  );
}
